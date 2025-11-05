import React, { useState } from "react";

export function AiAgent({ onAddTask, onRemoveTask, onMoveTask, onEditTask }) {
	const [input, setInput] = useState("");
	const [reply, setReply] = useState("");
	const [loading, setLoading] = useState(false);
	const [listening, setListening] = useState(false);

	const sendPrompt = async (textToSend) => {
		const promptText = textToSend || input;
		if (!promptText.trim()) return;
		setLoading(true);
		setReply("");

		try {
			const res = await fetch("http://localhost:4000/api/chat", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ prompt: promptText }),
			});

			if (!res.ok) throw new Error(`Server error: ${res.status}`);

			const data = await res.json();
			setReply(data.reply || "Brak odpowiedzi od AI.");

			const commands = data.commands || {};
			applyCommands(commands);
		} catch (error) {
			console.error("Błąd komunikacji z AI:", error);
			setReply(
				"Błąd komunikacji z AI. Sprawdź, czy backend działa na porcie 4000 i czy model AI jest poprawnie skonfigurowany."
			);
		} finally {
			setLoading(false);
			setInput("");
		}
	};

	// 🔧 Obsługa wszystkich typów komend z backendu
	const applyCommands = (commands) => {
		if (Array.isArray(commands.add_tasks)) {
			commands.add_tasks.forEach((task) => onAddTask(task));
		}
		if (Array.isArray(commands.remove_tasks)) {
			commands.remove_tasks.forEach((task) => onRemoveTask(task));
		}
		if (Array.isArray(commands.move_tasks)) {
			commands.move_tasks.forEach(({ task, column }, i) => {
				setTimeout(() => {
					if (task && column) onMoveTask(task, column);
				}, i * 50);
			});
		}
		if (Array.isArray(commands.edit_tasks)) {
			commands.edit_tasks.forEach(({ task, new_name }) => {
				if (task && new_name) onEditTask(task, new_name);
			});
		}
	};

	// 🎤 Funkcja do dyktowania głosowego
	const handleVoiceInput = () => {
		const SpeechRecognition =
			window.SpeechRecognition || window.webkitSpeechRecognition;

		if (!SpeechRecognition) {
			alert("Twoja przeglądarka nie obsługuje rozpoznawania mowy.");
			return;
		}

		const recognition = new SpeechRecognition();
		recognition.lang = "pl-PL";
		recognition.interimResults = false;
		recognition.maxAlternatives = 1;

		setListening(true);
		recognition.start();

		recognition.onresult = (event) => {
			const spokenText = event.results[0][0].transcript;
			setInput(spokenText);
			sendPrompt(spokenText); // od razu wysyłamy do API
			setListening(false);
		};

		recognition.onerror = (event) => {
			console.error("Błąd rozpoznawania mowy:", event.error);
			if (event.error === "network") {
				alert(
					"Błąd sieci w rozpoznawaniu mowy. Spróbuj ponownie lub odśwież stronę."
				);
			}
			setListening(false);
		};

		recognition.onend = () => {
			setListening(false);
		};
	};

	return (
		<div
			style={{
				border: "1px solid #ccc",
				padding: "1rem",
				marginBottom: "1rem",
			}}
		>
			<h3>🤖 Agent AI</h3>
			<div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
				<input
					type="text"
					placeholder="Np. 'Zmień nazwę zadania 3 na Nowy opis', 'Przenieś #2 do done'"
					value={input}
					onChange={(e) => setInput(e.target.value)}
					onKeyDown={(e) => e.key === "Enter" && sendPrompt()}
					style={{ flex: 1, padding: "0.5rem" }}
				/>
				<button
					onClick={sendPrompt}
					disabled={loading}
					style={{ padding: "0.5rem 1rem" }}
				>
					{loading ? "Przetwarzam..." : "Wyślij"}
				</button>
				<button
					onClick={handleVoiceInput}
					disabled={listening}
					style={{ padding: "0.5rem 1rem" }}
				>
					{listening ? "Nagrywam..." : "Dyktuj"}
				</button>
			</div>

			{reply && (
				<div
					style={{
						marginTop: "1rem",
						backgroundColor: "#f0f0f0",
						padding: "0.5rem",
						whiteSpace: "pre-wrap",
						fontSize: "0.8em",
					}}
				>
					<b>Odpowiedź AI (raw):</b>
					<br />
					{reply}
				</div>
			)}
		</div>
	);
}
