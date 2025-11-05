import React, { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function Column({ title, tasks, colKey, moveTask }) {
	const listRef = useRef(null);

	const handleDragStart = (e, task) => {
		e.dataTransfer.setData("taskPartialName", task);
	};

	const handleDragOver = (e) => {
		e.preventDefault();
	};

	const handleDrop = (e) => {
		e.preventDefault();
		const taskPartialName = e.dataTransfer.getData("taskPartialName");
		if (!taskPartialName) return;

		const listRect = listRef.current.getBoundingClientRect();
		const dropY = e.clientY - listRect.top; // pozycja względem listy
		// oblicz wysokość jednego elementu aproksymacyjnie:
		const itemHeight = listRect.height / (tasks.length || 1);
		// oblicz indeks:
		let targetIndex = Math.floor(dropY / itemHeight);
		if (targetIndex < 0) targetIndex = 0;
		if (targetIndex > tasks.length) targetIndex = tasks.length;

		moveTask(taskPartialName, colKey, targetIndex);
	};

	return (
		<motion.div
			key={colKey}
			style={{
				flex: 1,
				background: "#eee",
				padding: "1rem",
				borderRadius: "6px",
				minHeight: "200px",
				minWidth: "200px",
			}}
			onDrop={handleDrop}
			onDragOver={handleDragOver}
		>
			<h2 style={{ textTransform: "uppercase", textAlign: "center" }}>
				{title} ({tasks.length})
			</h2>
			<motion.ul
				ref={listRef}
				layout
				style={{
					listStyle: "none",
					padding: 0,
					display: "flex",
					flexDirection: "column",
					gap: "0.5rem",
				}}
			>
				<AnimatePresence initial={false}>
					{tasks.map((task) => (
						<motion.li
							key={task}
							layout
							initial={{ opacity: 0, y: -20, scale: 0.9 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, height: 0 }}
							transition={{ duration: 0.2 }}
							style={{
								background: "white",
								padding: "0.7rem",
								borderRadius: "4px",
								boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
								cursor: "grab",
							}}
							draggable
							onDragStart={(e) => handleDragStart(e, task)}
						>
							{task}
						</motion.li>
					))}
				</AnimatePresence>
			</motion.ul>
		</motion.div>
	);
}
