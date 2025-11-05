// frontend/src/App.jsx

import React, { useState, useRef } from "react";
import { AiAgent } from "./AiAgent";
import { Column } from "./Column";
import { motion } from "framer-motion";

export default function App() {
	// Kolumny i stan zadań
	const [columns, setColumns] = useState({
		todo: [],
		doing: [],
		done: [],
	});

	const taskCounter = useRef(0); // Licznik ID dla nowych zadań // --- Funkcje Zarządzające Stanem ---

	const addTask = (taskName) => {
		const newTask = `${taskName} (#${taskCounter.current++})`;
		setColumns((prev) => ({
			...prev,
			todo: [newTask, ...prev.todo], // Dodaj na początek
		}));
	};

	const removeTask = (taskPartialName) => {
		setColumns((prev) => {
			const newCols = {}; // Przeszukaj wszystkie kolumny i filtruj
			Object.entries(prev).forEach(([key, tasks]) => {
				newCols[key] = tasks.filter(
					(t) => !t.toLowerCase().includes(taskPartialName.toLowerCase())
				);
			});
			return newCols;
		});
	};

	const editTask = (taskIdentifier, newName) => {
		setColumns((prev) => {
			const newCols = {};
			const idMatch = taskIdentifier.match(/#?(\d+)/);
			const taskId = idMatch ? `#${idMatch[1]}` : null;

			Object.entries(prev).forEach(([key, tasks]) => {
				newCols[key] = tasks.map((t) => {
					const matchesByText = t
						.toLowerCase()
						.includes(taskIdentifier.toLowerCase());
					const matchesById = taskId && t.includes(taskId);
					if (matchesByText || matchesById) {
						// zachowaj ID jeśli jest
						const idSuffix = t.match(/#\d+/)?.[0] || "";
						return `${newName.trim()} (${idSuffix})`;
					}
					return t;
				});
			});

			return newCols;
		});
	};

	const moveTask = (taskIdentifier, toColumn, targetIndex = null) => {
		setColumns((prev) => {
			if (!prev[toColumn]) return prev;

			// 1. Znajdź zadanie + z której kolumny pochodzi
			let taskToMove = null;
			let fromColumn = null;
			let fromIndex = -1;

			const idMatch = taskIdentifier && taskIdentifier.match(/#?(\d+)/);
			const taskId = idMatch ? `#${idMatch[1]}` : null;
			const lowerIdentifier = (taskIdentifier || "").toLowerCase();

			// Zbuduj kopię kolumn bez przenoszonego zadania
			const newCols = Object.fromEntries(
				Object.entries(prev).map(([colKey, tasks]) => {
					const filtered = [];
					tasks.forEach((t, idx) => {
						const matchesByText =
							lowerIdentifier && t.toLowerCase().includes(lowerIdentifier);
						const matchesById = taskId && t.includes(taskId);
						if ((matchesByText || matchesById) && taskToMove === null) {
							taskToMove = t;
							fromColumn = colKey;
							fromIndex = idx;
							// nie dodajemy do filtered -> usuwamy
						} else {
							filtered.push(t);
						}
					});
					return [colKey, filtered];
				})
			);

			if (!taskToMove) {
				// nic nie znaleziono — zwracamy poprzedni stan bez zmian
				return prev;
			}

			// 2. Wstaw w docelowe miejsce
			const targetTasks = [...(newCols[toColumn] || [])];

			// Jeśli przenosimy w obrębie tej samej kolumny, to fromIndex był przed usunięciem.
			// Ponieważ już usunęliśmy element, jeśli fromColumn === toColumn i fromIndex < targetIndex,
			// to docelowy index zmniejszył się o 1.
			if (fromColumn === toColumn && targetIndex !== null) {
				if (fromIndex < targetIndex) {
					targetIndex = targetIndex - 1;
				}
			}

			// defensywne zabezpieczenia indeksu
			if (
				targetIndex === null ||
				targetIndex < 0 ||
				targetIndex > targetTasks.length
			) {
				// domyślnie wstaw na koniec
				targetTasks.push(taskToMove);
			} else {
				targetTasks.splice(targetIndex, 0, taskToMove);
			}

			newCols[toColumn] = targetTasks;

			return newCols;
		});
	};

	return (
		<div
			style={{
				maxWidth: "1200px",
				margin: "2rem auto",
				fontFamily: "sans-serif",
				padding: "0 1rem",
			}}
		>
			      <h1>📝 Kanban z Agentem AI</h1>           {" "}
			<AiAgent
				onAddTask={addTask}
				onRemoveTask={removeTask}
				onMoveTask={moveTask}
				onEditTask={editTask}
			/>
			           {" "}
			<motion.div
				layout // Płynne animowanie całego kontenera (np. przy usuwaniu kolumny)
				style={{
					display: "flex",
					gap: "1.5rem",
					justifyContent: "space-between",
					padding: "1rem",
					border: "1px solid #ddd",
					borderRadius: "8px",
					backgroundColor: "#f9f9f9",
				}}
			>
				       {" "}
				<Column
					title="Do Zrobienia"
					tasks={columns.todo}
					colKey="todo"
					moveTask={moveTask}
				/>
				       {" "}
				<Column
					title="W Trakcie"
					tasks={columns.doing}
					colKey="doing"
					moveTask={moveTask}
				/>
				       {" "}
				<Column
					title="Zrobione"
					tasks={columns.done}
					colKey="done"
					moveTask={moveTask}
				/>
				     {" "}
			</motion.div>
			   {" "}
		</div>
	);
}
