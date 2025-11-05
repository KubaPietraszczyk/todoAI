// backend/server.js

import express from "express";
import cors from "cors";
import Replicate from "replicate";
import dotenv from "dotenv";
dotenv.config({ override: true });

const app = express();
const PORT = 4000;

console.log("Token Replicate:", process.env.REPLICATE_API_TOKEN);

app.use(cors());
app.use(express.json());

const replicate = new Replicate({
	auth: process.env.REPLICATE_API_TOKEN,
});

// --- Mapowanie Kolumn ---
const columnMapping = {
	todo: ["pierwsza", "todo", "do zrobienia", "otwarte"],
	doing: ["druga", "doing", "w trakcie", "w realizacji", "w toku"],
	done: ["trzecia", "done", "zrobione", "zakończone", "ukończone"],
};

const mapColumn = (column) => {
	column = column.toLowerCase().trim();
	for (const [key, values] of Object.entries(columnMapping)) {
		if (values.some((v) => column.includes(v))) {
			return key;
		}
	}
	return null;
};

// --- Instrukcja Systemowa z przykładem i "wolną wolą" ---
const getSystemInstruction = () => `
Jesteś inteligentnym asystentem zarządzania zadaniami w stylu Kanban.
Masz WOLNĄ WOLĘ, aby samodzielnie zaplanować logiczne kroki projektu lub zadania,
jeśli użytkownik o to poprosi (np. "stwórz plan nauki" lub "rozpisz projekt").
Zawsze odpowiadaj WYŁĄCZNIE w formacie czystego JSON:

{
  "add_tasks": ["nazwa zadania 1", "nazwa zadania 2"],
  "remove_tasks": ["fragment nazwy zadania do usunięcia"],
  "move_tasks": [
    {
      "task": "fragment nazwy zadania do przeniesienia",
      "column": "todo|doing|done|lub polski odpowiednik"
    }
  ]
}

### ZASADY
Instrukcje:
1. "add_tasks": Lista nowych zadań do utworzenia.
2. "remove_tasks": Lista zadań do usunięcia.
3. "move_tasks": Lista zadań do przeniesienia.
4. "edit_tasks": Lista zadań do zmiany treści.
5. Jeśli brak akcji, zwróć pusty JSON: { "add_tasks": [], "remove_tasks": [], "move_tasks": [], "edit_tasks": [] }.
6. Jeśli to możliwe, używaj ID zadań (np. "#3") do dokładnej identyfikacji.
7. ODPOWIEDŹ MUSI BYĆ CZYSTYM JSONEM.

### PRZYKŁAD:
Użytkownik: "Stwórz plan nauki do sprawdzianu z biologii"
Odpowiedź:
{
  "add_tasks": [
    "Przygotować notatki z działu 1 i 2",
    "Powtórzyć kluczowe pojęcia i definicje",
    "Rozwiązać przykładowe testy z poprzednich lat",
    "Zrobić quiz online z biologii",
    "Powtórzyć trudne zagadnienia w dniu przed sprawdzianem"
  ],
  "remove_tasks": [],
  "move_tasks": []
}

Użytkownik: "Przenieś zadanie quiz online do 'zrobione'"
Odpowiedź:
{
  "add_tasks": [],
  "remove_tasks": [],
  "move_tasks": [
    { "task": "quiz online", "column": "done" }
  ],
  "edit_tasks": [
    {
      "task": "fragment nazwy lub ID zadania do edycji",
      "new_name": "nowa treść zadania"
    }
  ]
}
`;



app.post("/api/chat", async (req, res) => {
	const userPrompt = req.body.prompt;
	const fullPrompt =
		getSystemInstruction() + "\n\nPROMPT UŻYTKOWNIKA: " + userPrompt;

	try {
		const output = await replicate.run("openai/gpt-5-nano", {
			input: {
				prompt: fullPrompt,
				system_prompt: getSystemInstruction(),
			},
		});

		const text = Array.isArray(output) ? output.join("") : output;

		let json = { add_tasks: [], remove_tasks: [], move_tasks: [] };

		try {
			const parsed = JSON.parse(text.trim());
			json = { ...json, ...parsed };
		} catch (e) {
			const match = text.match(/\{[\s\S]*\}/);
			if (match) {
				const parsed = JSON.parse(match[0]);
				json = { ...json, ...parsed };
			} else {
				console.warn("AI zwróciło nieprawidłowy format JSON:", text);
			}
		}

		json.add_tasks = Array.isArray(json.add_tasks) ? json.add_tasks : [];
		json.remove_tasks = Array.isArray(json.remove_tasks)
			? json.remove_tasks
			: [];
		json.move_tasks = Array.isArray(json.move_tasks) ? json.move_tasks : [];

		json.move_tasks = json.move_tasks
			.map((task) => {
				const mappedColumn = task.column ? mapColumn(task.column) : null;
				return {
					task: task.task,
					column: mappedColumn,
				};
			})
			.filter((task) => task.task && task.column);

		res.json({ reply: text, commands: json });
	} catch (error) {
		console.error("Błąd komunikacji z AI:", error);
		res.status(500).json({ error: "Błąd komunikacji z AI" });
	}
});

app.listen(PORT, () => {
	console.log(`Server działa na http://localhost:${PORT}`);
});
