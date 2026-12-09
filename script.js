(() => {
	"use strict";

	const canvas = document.getElementById("game-canvas");
	const ctx = canvas.getContext("2d");
	const W = canvas.width;
	const H = canvas.height;
	const screens = [...document.querySelectorAll(".screen")];
	const $ = (id) => document.getElementById(id);
	const recentSoundTimes = new Map();
	const levelData = [
		{ name: "THE DESCENT", subtitle: "Old Shaft / 01", width: 1840, valve: [430, 410], tray: [1010, 410], exit: 1730, platforms: [[220,380,112,14],[390,340,122,14],[605,385,110,14],[820,342,132,14],[1060,380,112,14],[1280,335,130,14],[1495,385,105,14]], hazards: [[700,420,32,28,"ore"]], pulse: 0 },
		{ name: "THE STEAM CHAMBER", subtitle: "Steamworks / 02", width: 2400, autoclaves: [480, 1420], trays: [735, 1715], exit: 2310, barriers: [{x:1120,offset:0},{x:1980,offset:5.1}], vents: [{x:905,offset:0},{x:1465,offset:2.4},{x:1880,offset:4.8}], movers: [{platform:4,range:18,speed:1.25,phase:0},{platform:7,range:22,speed:1.05,phase:2.2}], gaps: [[990,1040],[1570,1630]], platforms: [[220,360,120,14],[400,310,120,14],[610,355,125,14],[820,300,120,14],[1030,350,130,14],[1240,290,125,14],[1450,350,120,14],[1650,300,120,14],[1850,350,120,14],[2070,300,120,14]], hazards: [], pulse: 0 },
		{ name: "MAGNETIC ORE ZONE", subtitle: "Cobalt Shelf / 03", width: 2250, valve: [610,410], tray: [1840,410], exit: 2150, nodes: [520,1110,1690], crystals: [300,850,1430], autoclave: 1940, checkpoints: [0,1020,1550], gaps: [[900,966],[1320,1382],[1744,1804]], movers: [{platform:2,range:18,speed:1.2},{platform:5,range:20,speed:1.05}], platforms: [[220,355,105,14],[390,300,120,14],[590,350,110,14],[790,285,112,14],[985,345,120,14],[1190,298,115,14],[1400,350,112,14],[1605,290,130,14],[1830,345,115,14]], hazards: [[730,420,40,28,"ore"],[1135,420,38,28,"ore"],[1730,420,42,28,"ore"]], pulse: 1, tremors: true },
		{ name: "THE PRESSURE CORE", subtitle: "Autoclave Hall / 04", width: 2380, valve: [800,410], tray: [2120,410], exit: 2295, valves: [380,800,1220,1640], machines: [1800,1940,2080], trays: [1870,2010,2170], checkpoints: [0,960,1600], gaps: [[682,742],[1020,1084],[1492,1550],[1700,1750]], movers: [{platform:3,range:17,speed:1.15},{platform:7,range:14,speed:1.35}], platforms: [[210,350,105,14],[380,292,110,14],[565,345,112,14],[765,278,115,14],[960,340,110,14],[1155,285,115,14],[1360,345,110,14],[1555,275,115,14],[1755,340,110,14],[1950,290,112,14]], hazards: [[690,420,42,28,"ore"],[1065,420,40,28,"ore"],[1450,420,44,28,"ore"]], pulse: 2 },
		{ name: "THE COBALT CORE", subtitle: "Central Array / 05", width: 2580, valve: [760,410], array: 2390, tray: [2260,410], trays: [2260], exit: 2500, nodes: [560,1180,1840], crystals: [300,900,1530], valves: [760,1320,1780,2060], checkpoints: [0,900,1580,2100], gaps: [[830,892],[1135,1197],[1464,1527],[1960,2024],[2310,2375]], barriers: [{x:990,color:"#e16e5b",nodes:1,offset:1.1},{x:1580,color:"#efb04d",nodes:2,offset:4.7},{x:2180,color:"#62e8e4",nodes:3,offset:8.2}], movers: [{platform:2,range:17,speed:1.4,phase:.7},{platform:5,range:22,speed:1.2,phase:2.1},{platform:8,range:17,speed:1.55,phase:4.2},{platform:10,range:20,speed:1.15,phase:5.5}], platforms: [[210,340,100,14],[375,275,110,14],[560,335,105,14],[740,265,105,14],[925,330,105,14],[1110,270,105,14],[1300,335,105,14],[1490,260,110,14],[1685,330,110,14],[1875,270,105,14],[2060,335,110,14],[2250,275,110,14]], hazards: [[650,420,42,28,"ore"],[1015,420,44,28,"ore"],[1380,420,46,28,"ore"],[1770,420,42,28,"ore"],[2140,420,46,28,"ore"]], pulse: 3, tremors: true }
	];
	const difficulties = {
		easy: { label: "EASY", timeLimit: 360, scoreMultiplier: .75, pressureMin: 38, pressureMax: 70, pressureHoldSeconds: 3.5, trayWindows: [[.45,.9],[.45,.9],[.45,.9]], summary: "6:00 TIME · WIDE TIMING WINDOWS · 0.75× SCORE" },
		medium: { label: "MEDIUM", timeLimit: 300, scoreMultiplier: 1, pressureMin: 46, pressureMax: 64, pressureHoldSeconds: 4.5, trayWindows: [[.58,.82],[.62,.82],[.55,.75]], summary: "5:00 TIME · STANDARD TASK TIMING · 1× SCORE" },
		hard: { label: "HARD", timeLimit: 240, scoreMultiplier: 1.5, pressureMin: 50, pressureMax: 58, pressureHoldSeconds: 1.8, trayWindows: [[.68,.74],[.7,.76],[.66,.72]], summary: "4:00 TIME · PRECISION TASK TIMING · 1.5× SCORE" }
	};
	function readStoredValue(key) {
		try { return window.localStorage.getItem(key); } catch { return null; }
	}
	function writeStoredValue(key, value) {
		try { window.localStorage.setItem(key, String(value)); return true; } catch { return false; }
	}
	function removeStoredValue(key) {
		try { window.localStorage.removeItem(key); return true; } catch { return false; }
	}
	function storedInteger(key, fallback, minimum, maximum) {
		const raw = readStoredValue(key);
		if (raw === null || !/^\d+$/.test(raw)) return fallback;
		const value = Number(raw);
		return Number.isSafeInteger(value) && value >= minimum && value <= maximum ? value : fallback;
	}
	const savedDifficulty = readStoredValue("cam-difficulty");
	const initialDifficulty = Object.prototype.hasOwnProperty.call(difficulties, savedDifficulty) ? savedDifficulty : "medium";
	function storedToggle(key, fallback) {
		const stored = readStoredValue(key);
		return stored === null ? fallback : stored === "true";
	}
	function storedRange(key, fallback, min, max) {
		const raw = readStoredValue(key);
		const stored = Number(raw);
		return raw !== null && Number.isFinite(stored) ? Math.max(min, Math.min(max, stored)) : fallback;
	}
	const state = { screen: "menu-screen", level: 0, unlocked: storedInteger("cam-unlocked", 1, 1, levelData.length), difficulty: initialDifficulty, running: false, paused: false, pauseStarted: null, time: 0, camera: 0, shake: 0, shakeEnabled: storedToggle("cam-shake-enabled", true), animationsEnabled: storedToggle("cam-animations-enabled", true), volume: storedRange("cam-volume", 70, 0, 100), brightness: storedRange("cam-brightness", 100, 70, 130), musicEnabled: storedToggle("cam-music-enabled", true), effectsEnabled: storedToggle("cam-effects-enabled", true), footstepTimer: 0, toastTimer: 0, keys: {}, touch: {}, particles: [], ambient: [], audio: null, musicTimer: null, lastFrame: 0, completed: 0, completedTasks: 0, deaths: 0, campaignCrystals: 0, score: 0, highScore: storedInteger("cam-high-score", 0, 0, Number.MAX_SAFE_INTEGER) };
	const player = { x: 70, y: 390, w: 22, h: 34, vx: 0, vy: 0, grounded: false, facing: 1, invulnerable: 0 };
	let levelState = null;
	let audioMuted = storedToggle("cam-audio-muted", false);
	let helpReturnScreen = "menu-screen";
	let helpOpener = null;

	function updateScoreboard() {
		$("current-score").textContent = state.score.toLocaleString();
		$("high-score").textContent = state.highScore.toLocaleString();
		$("menu-high-score").textContent = state.highScore.toLocaleString();
		$("completed-tasks").textContent = String(state.completedTasks);
		$("active-difficulty").textContent = difficulties[state.difficulty].label;
		$("shift-time").textContent = levelState ? formatTime(levelState.timeLimit - (levelState.timerStarted ? (performance.now() - levelState.timerStartTime) / 1000 : 0)) : "--:--";
	}
	function awardScore(points) {
		state.score += Math.round(points * difficulties[state.difficulty].scoreMultiplier);
		if (state.score > state.highScore) {
			state.highScore = state.score;
			writeStoredValue("cam-high-score", state.highScore);
		}
		updateScoreboard();
	}
	function resetProgress() {
		if (!window.confirm("Reset your best score and unlocked sector progress? This cannot be undone.")) return;
		state.highScore = 0;
		state.unlocked = 1;
		state.score = 0;
		state.completed = 0;
		state.completedTasks = 0;
		state.campaignCrystals = 0;
		removeStoredValue("cam-high-score");
		removeStoredValue("cam-unlocked");
		updateScoreboard();
		toast("BEST SCORE AND SECTOR PROGRESS RESET");
	}
	function completeTask(points) {
		state.completedTasks++;
		awardScore(points);
	}
	function pressureIsSafe(pressure) {
		const difficulty = difficulties[state.difficulty];
		return pressure >= difficulty.pressureMin && pressure <= difficulty.pressureMax;
	}
	function pressureStatus(pressure) {
		const difficulty = difficulties[state.difficulty];
		return pressure < difficulty.pressureMin ? "LOW" : pressure > difficulty.pressureMax ? "HIGH" : "SAFE";
	}
	function pressureHoldTarget() {
		return difficulties[state.difficulty].pressureHoldSeconds + (state.level === 4 ? .5 : 0);
	}
	function syncPressureZones() {
		const { pressureMin, pressureMax } = difficulties[state.difficulty];
		$("pressure-zones").style.gridTemplateColumns = `${pressureMin}fr ${pressureMax - pressureMin}fr ${100 - pressureMax}fr`;
		$("pressure-meter").style.background = `linear-gradient(90deg,#9a5142 0 ${pressureMin}%,#328c80 ${pressureMin}% ${pressureMax}%,#9a5142 ${pressureMax}% 100%)`;
	}
	function trayTimingIsSafe(index, progress) {
		const [start, end] = difficulties[state.difficulty].trayWindows[index] || difficulties[state.difficulty].trayWindows[0];
		return progress >= start && progress <= end;
	}
	function formatTime(seconds) {
		const remaining = Math.max(0, Math.ceil(seconds));
		return `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;
	}
	function selectDifficulty(difficulty) {
		if (!Object.prototype.hasOwnProperty.call(difficulties, difficulty)) return;
		state.difficulty = difficulty;
		writeStoredValue("cam-difficulty", difficulty);
		document.querySelectorAll("[data-difficulty]").forEach((button) => {
			button.setAttribute("aria-pressed", String(button.dataset.difficulty === difficulty));
		});
		$("difficulty-summary").textContent = difficulties[difficulty].summary;
		updateScoreboard();
	}
	function applyVolume() {
		$("volume-slider").value = String(state.volume);
		$("volume-value").textContent = `${state.volume}%`;
		if (state.audio) {
			try { state.audio.master.gain.setTargetAtTime(audioMuted ? 0 : .075 * state.volume / 100, state.audio.ctx.currentTime, .06); }
			catch { state.audio = null; }
		}
	}
	function applyBrightness() {
		$("brightness-slider").value = String(state.brightness);
		$("brightness-value").textContent = `${state.brightness}%`;
		document.documentElement.style.setProperty("--game-brightness", `${state.brightness}%`);
	}
	function syncSettingToggles() {
		[["music-toggle", "musicEnabled"], ["effects-toggle", "effectsEnabled"], ["shake-toggle", "shakeEnabled"], ["animations-toggle", "animationsEnabled"]].forEach(([id, key]) => {
			$(id).classList.toggle("is-on", state[key]);
			$(id).setAttribute("aria-checked", String(state[key]));
		});
		document.documentElement.classList.toggle("animations-disabled", !state.animationsEnabled);
	}
	function createMuteControl() {
		const effectsRow = $("effects-toggle").closest(".setting-row");
		if (!effectsRow) return;
		const row = document.createElement("div");
		row.className = "setting-row";
		const description = document.createElement("div");
		const title = document.createElement("strong");
		const detail = document.createElement("small");
		const button = document.createElement("button");
		const thumb = document.createElement("span");
		title.textContent = "Mute all audio";
		detail.textContent = "Silence music and sound effects";
		button.type = "button";
		button.className = "toggle-button";
		button.id = "mute-toggle";
		button.setAttribute("role", "switch");
		button.setAttribute("aria-label", "Mute all audio");
		button.setAttribute("aria-checked", "false");
		button.append(thumb);
		description.append(title, detail);
		row.append(description, button);
		effectsRow.after(row);
		button.addEventListener("click", toggleAudioMute);
	}
	function createProgressControl() {
		const applyButton = $("settings-screen").querySelector(".dialog-action");
		if (!applyButton) return;
		const row = document.createElement("div");
		row.className = "setting-row reset-progress-row";
		const description = document.createElement("div");
		const title = document.createElement("strong");
		const detail = document.createElement("small");
		const button = document.createElement("button");
		title.textContent = "Saved game progress";
		detail.textContent = "Clear best score and unlocked sectors";
		button.type = "button";
		button.className = "secondary-button reset-progress-button";
		button.id = "reset-progress-button";
		button.textContent = "RESET";
		button.setAttribute("aria-label", "Reset saved score and level progress");
		description.append(title, detail);
		row.append(description, button);
		applyButton.before(row);
		button.addEventListener("click", resetProgress);
	}
	function toggleAudioMute() {
		audioMuted = !audioMuted;
		writeStoredValue("cam-audio-muted", audioMuted);
		const button = $("mute-toggle");
		button.classList.toggle("is-on", audioMuted);
		button.setAttribute("aria-checked", String(audioMuted));
		button.setAttribute("aria-label", audioMuted ? "Unmute all audio" : "Mute all audio");
		if (!audioMuted) ensureAudio();
		applyVolume();
	}
	function persistSetting(key) {
		const storageKeys = { musicEnabled: "cam-music-enabled", effectsEnabled: "cam-effects-enabled", shakeEnabled: "cam-shake-enabled", animationsEnabled: "cam-animations-enabled" };
		writeStoredValue(storageKeys[key], state[key]);
	}
	function showScreen(id) {
		if (id === "game-screen" && levelState && (!levelState.timerStarted || state.screen === "tutorial-screen")) {
			levelState.startTime = performance.now();
			levelState.timerStartTime = levelState.startTime;
			levelState.timerStarted = true;
		}
		const openingHelpFromGame = id === "how-screen" && state.screen === "game-screen";
		const keepingHelpPaused = id === "how-screen" && state.paused && state.pauseStarted !== null;
		if ((id === "pause-screen" || openingHelpFromGame) && !state.paused) {
			state.pauseStarted = performance.now();
			state.keys = {};
			state.touch = {};
		} else if (state.paused && id !== "pause-screen" && !keepingHelpPaused) {
			if (levelState && state.pauseStarted !== null) {
				const pauseDuration = performance.now() - state.pauseStarted;
				levelState.startTime += pauseDuration;
				levelState.timerStartTime += pauseDuration;
			}
			state.pauseStarted = null;
		}
		screens.forEach((screen) => screen.classList.toggle("is-visible", screen.id === id));
		state.screen = id;
		state.running = id === "game-screen";
		state.paused = id === "pause-screen" || (id === "how-screen" && state.pauseStarted !== null);
		if (state.paused && state.audio?.ctx.state === "running") state.audio.ctx.suspend().catch(() => {});
		else if (state.running && !audioMuted && state.audio?.ctx.state === "suspended") state.audio.ctx.resume().catch(() => {});
	}
	function pauseGame() {
		if (state.screen !== "game-screen") return;
		showScreen("pause-screen");
		$("resume-button").focus();
	}
	function resumeGame() {
		if (state.screen !== "pause-screen") return;
		showScreen("game-screen");
		$("pause-button").focus();
	}
	function openHelp() {
		helpReturnScreen = state.screen;
		helpOpener = document.activeElement;
		showScreen("how-screen");
		$("help-close-button").focus();
	}
	function closeHelp() {
		showScreen(helpReturnScreen);
		if (helpOpener && typeof helpOpener.focus === "function") helpOpener.focus();
		helpOpener = null;
	}
	function makeLevelState(index) {
		const data = levelData[index];
		const startTime = performance.now();
		return { valve: false, tray: false, valves: (data.valves || []).map(() => false), machines: (data.machines || []).map(() => false), trays: (data.trays || []).map(() => false), stabilized: false, pressure: 12, pressureBand: "LOW", stable: 0, pressureAttempt: 0, pressureStarted: null, autoclaves: (data.autoclaves || []).map(() => false), nodes: (data.nodes || []).map(() => false), crystals: (data.crystals || []).map((x) => ({ x, collected: false })), autoclave: false, process: null, movers: (data.movers || []).map((mover) => ({ ...mover, offset: 0, tremorBlend: 0 })), barrierPhases: [], ventPhases: [], tremor: { mode: "idle", timer: 7, remaining: 0 }, checkpoint: 0, hudTimer: 0, lastWarning: 0, hazards: data.hazards.map(([x,y,w,h,type],i) => ({x,y,w,h,type,phase:i*2.7,active:false,warning:false})), pulse: 0, startTime, timerStartTime: startTime, timerStarted: false, timeLimit: difficulties[state.difficulty].timeLimit, scoreAtStart: state.score, hits: 0 };
	}
	function requestLandscapeOrientation() {
		if (!window.matchMedia("(pointer: coarse)").matches) return;
		const orientation = window.screen.orientation;
		if (typeof orientation?.lock !== "function") return;
		try { orientation.lock("landscape").catch(() => {}); } catch {}
	}
	function startLevel(index) {
		if (index >= state.unlocked) { toast("SECTOR LOCKED — COMPLETE THE PRIOR DESCENT"); return; }
		requestLandscapeOrientation();
		if (index === 0) { state.campaignCrystals = 0; state.score = 0; state.completedTasks = 0; updateScoreboard(); }
		$("gameover-copy").textContent = "Three strikes. Your secured checkpoint is still available.";
		state.level = index;
		state.pauseStarted = null;
		levelState = makeLevelState(index);
		player.x = 68; player.y = 390; player.vx = 0; player.vy = 0; player.invulnerable = 0; player.supportPlatform = null;
		state.camera = 0; state.completed = 0; state.deaths = 0; state.footstepTimer = 0;
		$("hud-level").textContent = String(index + 1).padStart(2, "0");
		$("hud-name").textContent = levelData[index].name;
		updateHud();
		showScreen("game-screen");
		ensureAudio();
	}
	function updateHud() {
		updateScoreboard();
		const data = levelData[state.level];
		$("pressure-panel").classList.remove("is-active");
		if (state.level === 2) {
			const crystalCount = levelState.crystals.filter((crystal) => crystal.collected).length;
			const nodeCount = levelState.nodes.filter(Boolean).length;
			let objective = crystalCount < nodeCount + 1 && nodeCount < 3 ? `Recover crystal ${nodeCount + 1} of 3` : nodeCount < 3 ? `Activate energy node ${nodeCount + 1} of 3` : !levelState.autoclave ? "Restore the damaged autoclave" : "Reach the extraction lift";
			if (nodeCount === 3 && !levelState.autoclave) objective = "Restore the damaged autoclave";
			if (levelState.autoclave) objective = "Reach the extraction lift";
			$("hud-objective").textContent = objective;
			$("mission-progress").innerHTML = [...levelState.nodes, levelState.autoclave].map((done) => `<i class="progress-dot${done ? " done" : ""}"></i>`).join("");
			const tremor = levelState.tremor.mode === "idle" ? `NEXT TREMOR ${levelState.tremor.timer.toFixed(1)}s` : `TREMOR ${levelState.tremor.mode.toUpperCase()} ${levelState.tremor.remaining.toFixed(1)}s`;
			const readout = $("mission-detail");
			if (readout) readout.textContent = `CRYSTALS ${crystalCount}/3 · NODES ${nodeCount}/3 · ${tremor}`;
			$("hud-name").textContent = data.name;
			return;
		}
		if (state.level === 4) {
			syncPressureZones();
			const crystalCount = levelState.crystals.filter((crystal) => crystal.collected).length;
			const nodeCount = levelState.nodes.filter(Boolean).length;
			const valveCount = levelState.valves.filter(Boolean).length;
			const holdTarget = pressureHoldTarget(), pressureLabel = pressureStatus(levelState.pressure);
			const phase = data.barriers.map((barrier) => barrierState(barrier, (performance.now() - levelState.startTime) / 1000)).find((barrier, index) => nodeCount < data.barriers[index].nodes || barrier.label !== "CYAN") || { label: "CYAN", remaining: 0 };
			let objective = "Reach the extraction lift";
			if (nodeCount < 3) objective = crystalCount <= nodeCount ? `Recover core crystal ${nodeCount + 1} of 3` : `Restore energy node ${nodeCount + 1} of 3`;
			else if (valveCount < 4) objective = `Activate core valve ${valveCount + 1} of 4`;
			else if (!levelState.stabilized) objective = "Hold the core in the SAFE band";
			else if (!levelState.trays[0]) objective = "Complete the final sterilization timing";
			$("hud-objective").textContent = objective;
			$("mission-progress").innerHTML = [...levelState.nodes, ...levelState.valves, Boolean(levelState.trays[0])].map((done) => `<i class="progress-dot${done ? " done" : ""}"></i>`).join("");
			$("mission-detail").textContent = `CRYSTALS ${crystalCount}/3 · NODES ${nodeCount}/3 · VALVES ${valveCount}/4 · GATE ${phase.label} ${phase.remaining.toFixed(1)}s`;
			const panelActive = nodeCount === 3 && valveCount > 0;
			$("pressure-panel").classList.toggle("is-active", panelActive);
			$("pressure-label").textContent = pressureLabel;
			$("pressure-label").className = pressureLabel === "SAFE" ? "is-safe" : pressureLabel === "HIGH" ? "is-high" : "";
			$("pressure-meter").classList.toggle("is-low", pressureLabel === "LOW");
			$("pressure-meter").classList.toggle("is-high", pressureLabel === "HIGH");
			$("pressure-needle").style.left = `${Math.max(1, Math.min(97, levelState.pressure))}%`;
			$("pressure-hold").textContent = `${levelState.stable.toFixed(1)} / ${holdTarget.toFixed(1)}s`;
			$("pressure-progress-bar").style.width = `${Math.min(100, levelState.stable / holdTarget * 100)}%`;
			const processProgress = levelState.process?.progress || 0, trayDone = Boolean(levelState.trays[0]);
			$("tray-progress").innerHTML = `<div class="tray-row${trayDone ? " done" : ""}"><span>CORE TRAY</span><div class="tray-track"><i style="width:${trayDone ? 100 : processProgress * 100}%"></i></div><strong>${trayDone ? "DONE" : levelState.process ? "RUN" : levelState.stabilized ? "READY" : "SEALED"}</strong></div>`;
			$("hud-name").textContent = data.name;
			return;
		}
		if (state.level === 3) {
			syncPressureZones();
			const valveCount = levelState.valves.filter(Boolean).length;
			const trayCount = levelState.trays.filter(Boolean).length;
			const trayIndex = levelState.trays.findIndex((done) => !done);
			const holdTarget = pressureHoldTarget(), safe = pressureIsSafe(levelState.pressure), pressureLabel = pressureStatus(levelState.pressure);
			let objective = "Reach the extraction lift";
			if (valveCount < 4) objective = `Activate pressure valve ${valveCount + 1} of 4`;
			else if (!levelState.stabilized) objective = "Hold pressure in the SAFE band";
			else if (trayCount < 3) objective = !levelState.machines[trayIndex] ? `Connect autoclave ${trayIndex + 1} of 3` : `Sterilize sealed tray ${trayIndex + 1} of 3`;
			$("hud-objective").textContent = objective;
			$("mission-progress").innerHTML = [...levelState.valves, ...levelState.machines, ...levelState.trays].map((done) => `<i class="progress-dot${done ? " done" : ""}"></i>`).join("");
			$("pressure-panel").classList.add("is-active");
			$("pressure-label").textContent = pressureLabel;
			$("pressure-label").className = safe ? "is-safe" : pressureLabel === "HIGH" ? "is-high" : "";
			$("pressure-meter").classList.toggle("is-low", pressureLabel === "LOW");
			$("pressure-meter").classList.toggle("is-high", pressureLabel === "HIGH");
			$("pressure-needle").style.left = `${Math.max(1, Math.min(97, levelState.pressure))}%`;
			$("pressure-hold").textContent = `${levelState.stable.toFixed(1)} / ${holdTarget.toFixed(1)}s`;
			$("pressure-progress-bar").style.width = `${Math.min(100, levelState.stable / holdTarget * 100)}%`;
			$("mission-detail").textContent = `VALVES ${valveCount}/4 · SAFE HOLD ${levelState.stable.toFixed(1)}/${holdTarget.toFixed(1)}s · TRAYS ${trayCount}/3`;
			$("tray-progress").innerHTML = data.trays.map((_, index) => {
				const done = levelState.trays[index], process = levelState.process?.index === index ? levelState.process.progress : 0;
				const progress = done ? 100 : process * 100, status = done ? "DONE" : process ? "RUN" : levelState.machines[index] ? "READY" : "SEALED";
				return `<div class="tray-row${done ? " done" : ""}"><span>TRAY 0${index + 1}</span><div class="tray-track"><i style="width:${progress}%"></i></div><strong>${status}</strong></div>`;
			}).join("");
			$("hud-name").textContent = data.name;
			return;
		}
		if (state.level === 1) {
			const machineDone = levelState.autoclaves.filter(Boolean).length;
			const trayDone = levelState.trays.filter(Boolean).length;
			const nextTray = levelState.trays.findIndex((done) => !done);
			let objective = "Reach the extraction lift";
			if (trayDone < 2) objective = !levelState.autoclaves[nextTray] ? `Activate autoclave ${nextTray + 1} of 2` : `Sterilize sealed tray ${nextTray + 1} of 2`;
			$("hud-objective").textContent = objective;
			$("mission-progress").innerHTML = [...levelState.autoclaves, ...levelState.trays].map((done) => `<i class="progress-dot${done ? " done" : ""}"></i>`).join("");
			const gate = data.barriers.reduce((nearest, item) => Math.abs(item.x - player.x) < Math.abs(nearest.x - player.x) ? item : nearest, data.barriers[0]);
			const phase = barrierState(gate, (performance.now() - levelState.startTime) / 1000);
			const process = levelState.process;
			const details = `AUTOCLAVES ${machineDone}/2 · TRAYS ${trayDone}/2 · GATE ${phase.label} ${phase.remaining.toFixed(1)}s`;
			const timing = process ? `<div class="timing-readout">TRAY ${process.index + 1} TIMING<div class="timing-track"><i style="width:${Math.min(100, process.progress * 100)}%"></i><b></b></div><small>${trayTimingIsSafe(process.index, process.progress) ? "SAFE WINDOW — PRESS E" : "WAIT FOR CYAN WINDOW"}</small></div>` : "";
			const readout = $("mission-detail");
			if (readout) readout.innerHTML = `${details}${timing}`;
			$("hud-name").textContent = data.name;
			return;
		}
		$("hud-objective").textContent = !levelState.valve ? "Prime the pressure valve" : !levelState.tray ? "Sterilize the sealed tray" : "Reach the extraction lift";
		$("mission-progress").innerHTML = [levelState.valve, levelState.tray].map((done) => `<i class="progress-dot${done ? " done" : ""}"></i>`).join("");
		$("hud-name").textContent = data.name;
		const readout = $("mission-detail");
		if (readout) readout.textContent = "";
	}
	function barrierState(barrier, elapsed) {
		const stages = [["RED", 5], ["AMBER", 1.4], ["CYAN", 4.6], ["AMBER", 1.4]];
		const cycleLength = 12.4;
		let time = (elapsed + barrier.offset) % cycleLength;
		for (const [label, duration] of stages) {
			if (time < duration) return { label, remaining: duration - time };
			time -= duration;
		}
		return { label: "RED", remaining: 0 };
	}
	function ventState(vent, elapsed) {
		const period = 8.5;
		const time = (elapsed + vent.offset) % period;
		if (time < 4.2) return { label: "IDLE", remaining: 4.2 - time };
		if (time < 5.5) return { label: "WARNING", remaining: 5.5 - time };
		if (time < 7.4) return { label: "STEAM", remaining: 7.4 - time };
		return { label: "CLEARING", remaining: period - time };
	}
	function toast(message) {
		const el = $("toast"); el.textContent = message; el.classList.add("show");
		clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => el.classList.remove("show"), 1700);
	}
	function openLevels() {
		const list = $("level-list"); list.innerHTML = "";
		levelData.forEach((level, i) => {
			const unlocked = i < state.unlocked;
			const button = document.createElement("button"); button.className = "level-choice"; button.disabled = !unlocked;
			button.innerHTML = `<span class="level-index">${String(i+1).padStart(2,"0")}</span><span class="level-detail"><strong>${level.name}</strong><small>${level.subtitle}</small></span><span class="level-lock">${unlocked ? "ACCESS ↗" : "LOCKED · ▣"}</span>`;
			if (unlocked) button.addEventListener("click", () => startLevel(i));
			list.append(button);
		});
		showScreen("levels-screen");
	}

	function ensureAudio() {
		if (audioMuted || (!state.musicEnabled && !state.effectsEnabled)) return;
		const AudioContext = window.AudioContext || window.webkitAudioContext;
		if (!AudioContext) return;
		try {
			if (!state.audio) {
				const audio = new AudioContext();
				const master = audio.createGain(); master.gain.value = .075 * state.volume / 100; master.connect(audio.destination);
				state.audio={ctx:audio,master,activeSfx:new Set()};
			}
			const musicAllowed = !["menu-screen", "levels-screen", "settings-screen", "how-screen"].includes(state.screen);
			if (musicAllowed && state.musicEnabled && !state.audio.lowGain) {
				const audio = state.audio.ctx, master = state.audio.master;
				const low = audio.createOscillator(); low.type = "triangle"; low.frequency.value = 55;
				const lowGain = audio.createGain(); lowGain.gain.value = .24; low.connect(lowGain); lowGain.connect(master); low.start();
				const filter = audio.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 220;
				const noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate); const channel = noiseBuffer.getChannelData(0);
				for (let i=0;i<channel.length;i++) channel[i]=(Math.random()*2-1)*.12;
				const noise = audio.createBufferSource(); noise.buffer=noiseBuffer; noise.loop=true;
				const noiseGain=audio.createGain(); noiseGain.gain.value=.18; noise.connect(filter);filter.connect(noiseGain);noiseGain.connect(master);noise.start();
				state.audio.low=low;state.audio.lowGain=lowGain;state.audio.noiseGain=noiseGain;state.audio.filter=filter;
				state.musicTimer=setInterval(() => { if (!state.musicEnabled || !state.audio || state.paused) return; const notes=[110,130.81,164.81,146.83];const osc=state.audio.ctx.createOscillator(),gain=state.audio.ctx.createGain();osc.type="sine";osc.frequency.value=notes[Math.floor(Math.random()*notes.length)];gain.gain.setValueAtTime(.0001,state.audio.ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.045,state.audio.ctx.currentTime+.12);gain.gain.exponentialRampToValueAtTime(.0001,state.audio.ctx.currentTime+1.6);osc.connect(gain);gain.connect(state.audio.master);osc.start();osc.stop(state.audio.ctx.currentTime+1.65); }, 1450);
			}
			if (state.audio.ctx.state === "suspended") state.audio.ctx.resume().catch(() => {});
		} catch {
			if (state.musicTimer) clearInterval(state.musicTimer);
			state.musicTimer = null;
			state.audio = null;
		}
	}
	function sound(type) {
		if (!state.effectsEnabled || audioMuted || state.paused) return;
		ensureAudio();
		if (!state.audio) return;
		const nowMs = performance.now(), cooldown = type === "move" ? 140 : type === "warning" ? 100 : 45;
		if (nowMs - (recentSoundTimes.get(type) ?? -Infinity) < cooldown) return;
		const activeSfx = state.audio.activeSfx;
		if (activeSfx.size >= 5) {
			if (type !== "gameover" && type !== "levelComplete") return;
			const oldest = activeSfx.values().next().value;
			try { oldest.stop(); } catch {}
			activeSfx.delete(oldest);
		}
		recentSoundTimes.set(type, nowMs);
		try {
			const audio=state.audio.ctx,presets={menu:{from:420,to:650,wave:"triangle",gain:.035,duration:.09},move:{from:105,to:72,wave:"triangle",gain:.035,duration:.075},jump:{from:185,to:460,wave:"triangle",gain:.065,duration:.18},collect:{from:620,to:1120,wave:"sine",gain:.065,duration:.24},interact:{from:285,to:470,wave:"triangle",gain:.055,duration:.16},hurt:{from:100,to:55,wave:"sawtooth",gain:.09,duration:.17},complete:{from:420,to:820,wave:"sine",gain:.07,duration:.3},levelComplete:{from:500,to:1040,wave:"sine",gain:.075,duration:.48},gameover:{from:220,to:58,wave:"triangle",gain:.085,duration:.58},warning:{from:250,to:170,wave:"square",gain:.07,duration:.17},steam:{from:130,to:95,wave:"sawtooth",gain:.07,duration:.17},barrier:{from:350,to:210,wave:"square",gain:.065,duration:.17}},preset=presets[type]||presets.interact,osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
			osc.type=preset.wave;osc.frequency.setValueAtTime(preset.from,now);osc.frequency.exponentialRampToValueAtTime(preset.to,now+preset.duration*.72);
			gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(preset.gain,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+preset.duration);osc.connect(gain);gain.connect(state.audio.master);
			activeSfx.add(osc);osc.onended=()=>{activeSfx.delete(osc);try{osc.disconnect();gain.disconnect();}catch{}};osc.start(now);osc.stop(now+preset.duration);
		} catch {}
	}

	function drawBackground() {
		const gradient=ctx.createLinearGradient(0,0,0,H);gradient.addColorStop(0,"#09171d");gradient.addColorStop(.58,"#15272b");gradient.addColorStop(1,"#091216");ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
		for(let layer=0;layer<3;layer++){
			const parallax=.12+layer*.13;ctx.fillStyle=["#0d2025","#12262a","#182b2d"][layer];ctx.beginPath();ctx.moveTo(0,H);
			for(let x=-30;x<=W+40;x+=30){const worldX=x+state.camera*parallax;const y=95+layer*52+Math.sin(worldX*.012+layer*4)*26+Math.sin(worldX*.034+layer)*12;ctx.lineTo(x,y);}
			ctx.lineTo(W,H);ctx.closePath();ctx.fill();
			for(let j=0;j<14;j++){const wx=(j*177+layer*63-state.camera*parallax*.8)%(W+120);const x=(wx+W+120)%(W+120)-40;const y=145+layer*44+(j*47%150);ctx.fillStyle=j%3===0?"#24515a":"#20373a";ctx.fillRect(x,y,5+(j%3)*3,2);if(j%3===0){ctx.fillStyle="#51c7ca";ctx.globalAlpha=.35+Math.sin(state.time*.003+j)*.18;ctx.fillRect(x+2,y,2,2);ctx.globalAlpha=1;}}
		}
		ctx.fillStyle="#52635a";ctx.fillRect(0,426,H===0?0:W,114);ctx.fillStyle="#344840";ctx.fillRect(0,426,W,5);
		for(const [start,end] of levelData[state.level].gaps||[]){const x=start-state.camera,w=end-start;if(x+w<0||x>W)continue;ctx.fillStyle="#081114";ctx.fillRect(x,423,w,117);ctx.fillStyle="#62a9a0";ctx.fillRect(x,423,3,7);ctx.fillRect(x+w-3,423,3,7);ctx.fillStyle="#14282b";for(let i=12;i<w;i+=17)ctx.fillRect(x+i,447+(i%3)*8,4,14);}
		for(let x=0;x<W;x+=48){const world=Math.floor((x+state.camera)/48);ctx.fillStyle=world%2?"#37483f":"#2b3c37";ctx.fillRect(x,433,24,3);ctx.fillStyle="#758073";ctx.fillRect(x+6,441,4,2);ctx.fillRect(x+33,439,5,3);ctx.fillStyle="#29434a";ctx.fillRect(x+19,452,12,2);}
		if(state.level===2){
			for(let i=0;i<8;i++){const x=((i*151-state.camera*.34+W*3)%(W+90))-45,y=150+(i*61%185)+Math.sin(state.time*.0016+i*2)*7,size=9+(i%3)*4;ctx.fillStyle=i%2?"#1b3842":"#263b43";ctx.beginPath();ctx.moveTo(x-size,y);ctx.lineTo(x-size*.55,y-size);ctx.lineTo(x+size*.35,y-size*.8);ctx.lineTo(x+size,y-2);ctx.lineTo(x+size*.55,y+size*.7);ctx.lineTo(x-size*.45,y+size);ctx.closePath();ctx.fill();ctx.fillStyle="#3a7382";ctx.globalAlpha=.5+.3*Math.sin(state.time*.003+i);ctx.fillRect(x-2,y-size*.35,4,size*.55);ctx.globalAlpha=1;}
			ctx.strokeStyle="#235163";ctx.lineWidth=2;for(let i=0;i<5;i++){const x=(80+i*219-state.camera*.19+W*5)%(W+130)-55;ctx.beginPath();ctx.moveTo(x,426);ctx.lineTo(x+Math.sin(i*3)*9,454);ctx.lineTo(x-15,481);ctx.lineTo(x+5,510);ctx.stroke();}
			for(let i=0;i<5;i++){const x=(110+i*211-state.camera*.24+W*5)%(W+110)-45,y=184+(i*43%135);ctx.strokeStyle="#3aa6bd";ctx.globalAlpha=.35+.25*Math.sin(state.time*.004+i);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);for(let n=1;n<7;n++)ctx.lineTo(x+n*7,y+Math.sin(state.time*.006+i+n)*8);ctx.stroke();ctx.fillStyle="#72e9f1";ctx.fillRect(x+19,y-2,3,3);ctx.globalAlpha=1;}
		}
		if(state.level===3){
			for(let row=0;row<3;row++){const y=126+row*36;ctx.fillStyle="#32484a";ctx.fillRect(0,y,W,12);ctx.fillStyle="#76867f";ctx.fillRect(0,y,W,3);for(let x=45;x<W;x+=150){ctx.fillStyle="#495e5c";ctx.fillRect(x,y-5,8,22);ctx.fillStyle=row===1?"#d7a455":"#4ebbb5";ctx.fillRect(x+2,y+5,4,3);}}
			for(let i=0;i<4;i++){const x=(145+i*275-state.camera*.22+W*4)%(W+170)-65,gearY=252+(i%2)*18;ctx.save();ctx.translate(x,gearY);ctx.rotate(state.time*.00032*(i%2?1:-1));ctx.strokeStyle="#667b75";ctx.lineWidth=10;ctx.beginPath();ctx.arc(0,0,31,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#293d3e";for(let tooth=0;tooth<8;tooth++){ctx.fillRect(-5,-46,10,17);ctx.rotate(Math.PI/4);}ctx.fillStyle="#d0a45f";ctx.fillRect(-5,-5,10,10);ctx.restore();}
			for(let i=0;i<3;i++){const x=(210+i*310-state.camera*.25+W*4)%(W+160)-70,stroke=Math.sin(state.time*.002+i)*9;ctx.fillStyle="#50615c";ctx.fillRect(x,80,24,12);ctx.fillStyle="#76847b";ctx.fillRect(x+5,92,14,118+stroke);ctx.fillStyle="#303f40";ctx.fillRect(x-4,198+stroke,32,14);ctx.fillStyle="#dba656";ctx.fillRect(x+4,216+stroke,16,4);}
			for(let i=0;i<5;i++){const x=(75+i*207-state.camera*.3+W*4)%(W+150)-60;ctx.fillStyle="#4b605d";ctx.fillRect(x,278,70,6);ctx.fillRect(x+8,284,54,49);ctx.fillStyle="#1a2c30";ctx.fillRect(x+13,291,44,34);ctx.fillStyle=i%2?"#58d8d1":"#e4ad55";ctx.fillRect(x+26,301,18,8);ctx.fillStyle="#d9e8df";ctx.fillRect(x+31,303,8,4);}
		}
		if(state.level===4){
			const coreGlow=ctx.createRadialGradient(W*.7,285,22,W*.7,285,430);coreGlow.addColorStop(0,"#174960");coreGlow.addColorStop(.42,"#0d2837");coreGlow.addColorStop(1,"#071219");ctx.fillStyle=coreGlow;ctx.fillRect(0,65,W,355);
			for(let i=0;i<5;i++){const x=((i*203-state.camera*.17+W*4)%(W+200))-75,base=345+(i%2)*18,size=34+(i%3)*15;ctx.fillStyle="#123b53";ctx.beginPath();ctx.moveTo(x-size,base);ctx.lineTo(x-size*.55,base-size*1.6);ctx.lineTo(x-size*.1,base-size*1.05);ctx.lineTo(x+size*.25,base-size*2.15);ctx.lineTo(x+size*.78,base-size*.78);ctx.lineTo(x+size,base);ctx.closePath();ctx.fill();ctx.globalAlpha=.6+.2*Math.sin(state.time*.002+i);ctx.fillStyle="#48c9e6";ctx.fillRect(x-3,base-size*1.35,6,size*.9);ctx.globalAlpha=.16;ctx.fillStyle="#6cf0ff";ctx.fillRect(x-size*.2,base-size*1.9,size*.7,size*1.8);ctx.globalAlpha=1;}
			for(let i=0;i<8;i++){const x=((i*153-state.camera*.3+W*5)%(W+120))-40,y=130+(i*41%155);ctx.fillStyle="#324b50";ctx.fillRect(x,y,145,9);ctx.fillStyle="#8a8e7c";ctx.fillRect(x+4,y,137,3);ctx.fillStyle=i%3===0?"#e65755":i%3===1?"#efb353":"#55dacf";ctx.fillRect(x+50,y+3,17,3);ctx.fillRect(x+103,y+3,17,3);}
			for(let i=0;i<3;i++){const x=(120+i*370-state.camera*.22+W*4)%(W+160)-70,y=222;ctx.save();ctx.translate(x,y);ctx.rotate(state.time*.00022*(i%2?1:-1));ctx.strokeStyle="#617c7b";ctx.lineWidth=13;ctx.beginPath();ctx.arc(0,0,66+i*7,0,Math.PI*2);ctx.stroke();ctx.strokeStyle="#253b43";ctx.lineWidth=8;ctx.beginPath();ctx.arc(0,0,43+i*7,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#87928a";for(let tooth=0;tooth<12;tooth++){ctx.fillRect(-6,-86-i*7,12,24);ctx.rotate(Math.PI/6);}ctx.fillStyle="#e4a957";ctx.fillRect(-9,-9,18,18);ctx.restore();}
			for(let i=0;i<4;i++){const x=(240+i*260-state.camera*.26+W*4)%(W+170)-75,offset=Math.sin(state.time*.002+i)*9;ctx.fillStyle="#516764";ctx.fillRect(x,88,24,16);ctx.fillStyle="#7e8980";ctx.fillRect(x+5,104,14,140+offset);ctx.fillStyle="#273d40";ctx.fillRect(x-8,238+offset,50,16);ctx.fillStyle=i%2?"#51d9d4":"#dba451";ctx.fillRect(x+4,258+offset,24,5);}
		}
		// Mine struts and hanging work lights give the parallax layers a readable scale.
		for(let x=25;x<W+50;x+=170){const sx=x-(state.camera*.48%170);ctx.fillStyle="#39494a";ctx.fillRect(sx,70,7,358);ctx.fillRect(sx-9,94,26,6);ctx.fillStyle="#d29a4d";ctx.fillRect(sx+7,98,4,4);ctx.fillStyle="#62c8c0";ctx.globalAlpha=.58+.2*Math.sin(state.time*.002+x);ctx.fillRect(sx+3,103,10,2);ctx.globalAlpha=1;}
		if(state.animationsEnabled)for(const particle of state.ambient){if(!state.paused){particle.x-=particle.speed;particle.y+=Math.sin(state.time*.001+particle.phase)*.12;if(particle.x<0){particle.x=W;particle.y=Math.random()*H;}}ctx.fillStyle=particle.color;ctx.globalAlpha=particle.alpha;ctx.fillRect(particle.x,particle.y,particle.size,particle.size);ctx.globalAlpha=1;}
	}
	function drawPlatform(x,y,w,h){ctx.fillStyle="#567067";ctx.fillRect(x,y,w,h);ctx.fillStyle="#9a9d77";ctx.fillRect(x,y,w,3);ctx.fillStyle="#354c47";ctx.fillRect(x,y+5,w,h-5);ctx.fillStyle="#1a3030";for(let i=8;i<w;i+=24)ctx.fillRect(x+i,y+8,7,3);}
	function drawWorld(){
		const data=levelData[state.level],cam=state.camera;
		data.platforms.forEach(([x,y,w,h],index)=>{const mover=levelState.movers.find(item=>item.platform===index),platformY=y+(mover?mover.offset:0),sx=x-cam;if(sx+w>=0&&sx<=W)drawPlatform(sx,platformY,w,h);});
		if(state.level===1){
			data.autoclaves.forEach((x,index)=>drawAutoclave(x-cam,394,index,levelState.autoclaves[index]));
			data.trays.forEach((x,index)=>drawIndustrialTray(x-cam,394,index,levelState.trays[index]));
			const elapsed=(performance.now()-levelState.startTime)/1000;
			data.barriers.forEach((barrier,index)=>drawBarrier(barrier,index,elapsed,cam));
			data.vents.forEach((vent,index)=>drawSteamVent(vent,index,elapsed,cam));
		}else if(state.level===2){
			data.crystals.forEach((x,index)=>drawMagneticCrystal(x-cam,390,levelState.crystals[index].collected,index));
			data.nodes.forEach((x,index)=>drawEnergyNode(x-cam,394,levelState.nodes[index],index));
			drawAutoclave(data.autoclave-cam,394,3,levelState.autoclave);
			drawTremorEffects();
		}else if(state.level===3){
			data.valves.forEach((x,index)=>drawPressureValve(x-cam,394,index,levelState.valves[index]));
			data.machines.forEach((x,index)=>drawAutoclave(x-cam,394,index,levelState.machines[index]));
			data.trays.forEach((x,index)=>drawIndustrialTray(x-cam,394,index,levelState.trays[index]));
		}else if(state.level===4){
			data.crystals.forEach((x,index)=>drawMagneticCrystal(x-cam,390,levelState.crystals[index].collected,index));
			data.nodes.forEach((x,index)=>drawEnergyNode(x-cam,394,levelState.nodes[index],index));
			data.valves.forEach((x,index)=>drawPressureValve(x-cam,394,index,levelState.valves[index]));
			data.barriers.forEach((barrier,index)=>drawCoreBarrier(barrier,index,(performance.now()-levelState.startTime)/1000,cam,levelState.nodes.filter(Boolean).length));
			drawAutoclave(data.array-cam,378,4,levelState.trays[0]);
			drawIndustrialTray(data.tray[0]-cam,394,0,levelState.trays[0]);
			drawTremorEffects();
		}else{
			const valve=data.valve||[0,410],tray=data.tray||[0,410];
			drawMachine(valve[0]-cam,394,"valve",levelState.valve);
			drawMachine(tray[0]-cam,394,"tray",levelState.tray);
		}
		drawLift(data.exit-cam,382,missionComplete(state.level));
		for(const hazard of levelState.hazards){const sx=hazard.x-cam;if(sx<-60||sx>W+60)continue;drawOre(hazard,sx);}
		drawPlayer(player.x-cam,player.y);
		if(state.animationsEnabled)for(let i=state.particles.length-1;i>=0;i--){const p=state.particles[i];if(!state.paused){p.x+=p.vx;p.y+=p.vy;p.life--;}ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.fillRect(p.x-cam,p.y,p.size,p.size);ctx.globalAlpha=1;if(!state.paused&&p.life<=0)state.particles.splice(i,1);}
	}
	function drawMagneticCrystal(x,y,collected,index){
		if(collected)return;const bob=Math.sin(state.time*.004+index*2)*5;ctx.globalAlpha=.16;ctx.fillStyle="#45d2ec";ctx.fillRect(x-16,y-22+bob,32,31);ctx.globalAlpha=1;ctx.fillStyle="#24607a";ctx.beginPath();ctx.moveTo(x,y-24+bob);ctx.lineTo(x+10,y-9+bob);ctx.lineTo(x+5,y+7+bob);ctx.lineTo(x-7,y+6+bob);ctx.lineTo(x-11,y-10+bob);ctx.closePath();ctx.fill();ctx.fillStyle="#63eff5";ctx.beginPath();ctx.moveTo(x,y-21+bob);ctx.lineTo(x+4,y-8+bob);ctx.lineTo(x+1,y+1+bob);ctx.lineTo(x-3,y-7+bob);ctx.closePath();ctx.fill();ctx.fillStyle="#dcffff";ctx.fillRect(x-1,y-17+bob,2,8);
	}
	function drawEnergyNode(x,y,active,index){
		ctx.fillStyle="#253a41";ctx.fillRect(x-19,y-27,38,33);ctx.fillStyle="#6e8988";ctx.fillRect(x-16,y-30,32,4);ctx.fillStyle="#19292d";ctx.fillRect(x-11,y-21,22,22);ctx.fillStyle=active?"#56e7eb":"#356173";ctx.beginPath();ctx.moveTo(x,y-19);ctx.lineTo(x+8,y-10);ctx.lineTo(x,y-1);ctx.lineTo(x-8,y-10);ctx.closePath();ctx.fill();ctx.fillStyle=active?"#d0ffff":"#54a9c1";ctx.fillRect(x-2,y-14,4,8);ctx.fillStyle="#83948b";ctx.fillRect(x-23,y+6,46,5);ctx.fillStyle=active?"#65f4e9":"#d8a552";ctx.fillRect(x-3,y-37,6,6);ctx.fillStyle="#d6e5de";ctx.font="7px 'IBM Plex Mono'";ctx.textAlign="center";ctx.fillText(`NODE 0${index+1} ${active?"ON":"OFF"}`,x,y-42);
	}
	function drawPressureValve(x,y,index,active){
		ctx.fillStyle="#263a3c";ctx.fillRect(x-22,y-25,44,31);ctx.fillStyle="#778a83";ctx.fillRect(x-19,y-25,38,4);ctx.fillStyle="#18282b";ctx.fillRect(x-15,y-18,30,20);ctx.fillStyle="#8b9690";ctx.fillRect(x-5,y-30,10,10);ctx.save();ctx.translate(x,y-35);ctx.rotate(active?state.time*.004*(index%2?-1:1):0);ctx.strokeStyle=active?"#70eee3":"#d69d4c";ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.stroke();for(let spoke=0;spoke<4;spoke++){ctx.fillRect(-2,-15,4,30);ctx.rotate(Math.PI/4);}ctx.fillStyle="#19292c";ctx.fillRect(-4,-4,8,8);ctx.restore();ctx.fillStyle=active?"#59dfd3":"#a55d48";ctx.fillRect(x-3,y-14,6,6);ctx.fillStyle="#dce8df";ctx.font="7px 'IBM Plex Mono'";ctx.textAlign="center";ctx.fillText(`VALVE 0${index+1} ${active?"OPEN":"CLOSED"}`,x,y-54);
	}
	function drawIndustrialTray(x,y,index,active){
		const colors=["#64d6cf","#d6a652","#75a8df"],color=colors[index%colors.length];ctx.fillStyle="#273a3b";ctx.fillRect(x-27,y-22,54,27);ctx.fillStyle="#89968a";ctx.fillRect(x-24,y-22,48,4);ctx.fillStyle="#182a2d";ctx.fillRect(x-19,y-16,38,17);ctx.fillStyle=active?"#aafcf0":color;ctx.fillRect(x-14,y-12,28,8);ctx.fillStyle=active?"#ddfff5":"#f0dfb8";ctx.fillRect(x-7,y-10,14,4);ctx.fillStyle="#87938a";ctx.fillRect(x-24,y+5,48,5);ctx.fillStyle="#d7e2d9";ctx.font="7px 'IBM Plex Mono'";ctx.textAlign="center";ctx.fillText(active?`TRAY 0${index+1} · STERILE`:`SEALED TRAY 0${index+1}`,x,y-27);if(active){ctx.globalAlpha=.45;ctx.fillStyle="#d9fff3";for(let i=0;i<3;i++){const rise=(state.time*.04+i*11)%24;ctx.fillRect(x-7+i*6,y-30-rise,3,5);}ctx.globalAlpha=1;}
	}
	function drawTremorEffects(){
		const tremor=levelState.tremor;
		if(tremor.mode==="warning"){
			ctx.globalAlpha=.18+.1*Math.sin(state.time*.02);ctx.fillStyle="#f2a94b";ctx.fillRect(0,67,W,20);ctx.globalAlpha=1;ctx.fillStyle="#ffd18b";ctx.font="bold 10px 'IBM Plex Mono'";ctx.textAlign="center";ctx.fillText(`MAGNETIC TREMOR IN ${tremor.remaining.toFixed(1)}s — MOVE TO STABLE GROUND`,W/2,81);
		}
		if(tremor.mode==="active"){
			ctx.globalAlpha=.35;ctx.strokeStyle="#65e7f2";ctx.lineWidth=3;for(let i=0;i<3;i++){const radius=(state.time*.25+i*125)%520;ctx.beginPath();ctx.ellipse(W*.55,H*.78,radius,Math.max(10,radius*.14),0,Math.PI,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;
			ctx.fillStyle="#8ff8ff";ctx.font="bold 9px 'IBM Plex Mono'";ctx.textAlign="center";ctx.fillText("MAGNETIC SURGE",W*.55,115);
		}
	}
	function drawAutoclave(x,y,index,active){
		ctx.fillStyle="#26383a";ctx.fillRect(x-34,y-35,68,42);ctx.fillStyle="#73847d";ctx.fillRect(x-31,y-35,62,4);ctx.fillStyle="#172629";ctx.fillRect(x-25,y-27,50,27);ctx.fillStyle=active?"#236c68":"#304b4e";ctx.fillRect(x-20,y-22,40,18);ctx.fillStyle=active?"#74fff0":"#dfaa58";ctx.fillRect(x-12,y-17,24,5);ctx.fillStyle="#9b9d80";ctx.fillRect(x-38,y+7,76,6);ctx.fillStyle="#536963";ctx.fillRect(x-27,y-41,7,6);ctx.fillRect(x+20,y-41,7,6);ctx.fillStyle=active?"#5de6dc":"#c18a48";ctx.fillRect(x-4,y-42,8,7);
		if(active){for(let i=0;i<3;i++){const puff=(state.time*.055+i*13)%28;ctx.globalAlpha=1-puff/32;ctx.fillStyle="#d8f6e8";ctx.fillRect(x-8+i*7,y-47-puff,4,6);}ctx.globalAlpha=1;}
		if(Math.abs(x-(player.x-state.camera))<75){ctx.fillStyle="#dcebe2";ctx.font="8px 'IBM Plex Mono'";ctx.textAlign="center";ctx.fillText(`AUTOCLAVE 0${index+1} ${active?"READY":"IDLE"}`,x,y-51);}
	}
	function drawBarrier(barrier,index,elapsed,cam){
		const x=barrier.x-cam;if(x<-20||x>W+20)return;const phase=barrierState(barrier,elapsed),colors={RED:"#ec6258",AMBER:"#efb353",CYAN:"#56e7db"},color=colors[phase.label];
		ctx.fillStyle="#273b3d";ctx.fillRect(x-13,302,26,124);ctx.fillStyle="#809089";ctx.fillRect(x-16,302,32,5);ctx.fillRect(x-16,421,32,5);ctx.globalAlpha=phase.label==="RED"?.76:phase.label==="AMBER"?.55:.2;ctx.fillStyle=color;ctx.fillRect(x-3,306,6,115);ctx.globalAlpha=.35;ctx.fillRect(x-10,306,20,115);ctx.globalAlpha=1;ctx.fillStyle=color;ctx.fillRect(x-4,318+Math.sin(state.time*.007)*4,8,3);ctx.fillRect(x-4,374-Math.sin(state.time*.007)*4,8,3);ctx.fillStyle="#071116";ctx.fillRect(x-23,285,46,13);ctx.fillStyle=color;ctx.font="7px 'IBM Plex Mono'";ctx.textAlign="center";ctx.fillText(`GATE ${String.fromCharCode(65+index)} ${phase.label}`,x,294);
	}
	function drawCoreBarrier(barrier,index,elapsed,cam,nodeCount){
		const x=barrier.x-cam;if(x<-24||x>W+24)return;const nodesReady=nodeCount>=barrier.nodes,phase=barrierState(barrier,elapsed),label=nodesReady?phase.label:"RED",colors={RED:"#eb5d55",AMBER:"#efb353",CYAN:"#5be7dd"},color=colors[label];
		ctx.fillStyle="#263a40";ctx.fillRect(x-17,290,34,136);ctx.fillStyle="#8b9183";ctx.fillRect(x-21,290,42,6);ctx.fillRect(x-21,420,42,6);ctx.globalAlpha=label==="CYAN"?.18:label==="AMBER"?.48:.76;ctx.fillStyle=color;ctx.fillRect(x-4,296,8,124);ctx.globalAlpha=.24;ctx.fillRect(x-12,296,24,124);ctx.globalAlpha=1;
		ctx.fillStyle=color;for(let i=0;i<4;i++){const y=302+((state.time*.08+i*31)%110);ctx.fillRect(x-2,y,4,8);}
		ctx.fillStyle="#071116";ctx.fillRect(x-43,271,86,15);ctx.fillStyle=color;ctx.font="7px 'IBM Plex Mono'";ctx.textAlign="center";ctx.fillText(nodesReady?`CORE GATE ${String.fromCharCode(65+index)} · ${label}`:`NODE ${barrier.nodes} REQUIRED`,x,281);
	}
	function drawSteamVent(vent,index,elapsed,cam){
		const x=vent.x-cam;if(x<-45||x>W+45)return;const phase=ventState(vent,elapsed);ctx.fillStyle="#273a39";ctx.fillRect(x-21,410,42,16);ctx.fillStyle="#758279";ctx.fillRect(x-24,407,48,5);ctx.fillStyle=phase.label==="STEAM"?"#e6aa54":phase.label==="WARNING"?"#efc173":"#54c8c0";ctx.fillRect(x-12,407,8,3);ctx.fillRect(x+4,407,8,3);
		if(phase.label==="STEAM"||phase.label==="WARNING"){ctx.globalAlpha=phase.label==="STEAM"?1:.35;for(let i=0;i<5;i++){const rise=(state.time*.045+i*8+index*11)%48,drift=Math.sin(state.time*.003+i+index)*5;ctx.fillStyle=i%2?"#d8e9de":"#9cc8c2";ctx.fillRect(x-7+drift+(i%3)*3,400-rise,5,7);}ctx.globalAlpha=1;}
		if(Math.abs(x-(player.x-state.camera))<68){ctx.fillStyle="#dcebe2";ctx.font="7px 'IBM Plex Mono'";ctx.textAlign="center";ctx.fillText(phase.label==="WARNING"?"VENT WARNING":phase.label==="STEAM"?"STEAM ACTIVE":"VENT CLEAR",x,396);}
	}
	function drawMachine(x,y,type,active){
		if(type==="valve"){
			ctx.fillStyle="#263a3c";ctx.fillRect(x-19,y-27,38,32);ctx.fillStyle="#78918a";ctx.fillRect(x-16,y-24,32,4);ctx.fillStyle="#1d2b2d";ctx.fillRect(x-12,y-19,24,22);ctx.fillStyle="#69817b";ctx.fillRect(x-2,y-31,4,10);ctx.fillStyle=active?"#62e8e4":"#d49443";ctx.fillRect(x-8,y-35,16,5);ctx.fillStyle="#536963";ctx.fillRect(x-22,y+4,44,5);ctx.fillStyle=active?"#61ece1":"#a05d3e";ctx.fillRect(x-4,y-15,8,7);if(active){ctx.globalAlpha=.3+.15*Math.sin(state.time*.01);ctx.fillStyle="#4af5e9";ctx.fillRect(x-24,y-39,48,3);ctx.globalAlpha=1;}
		}else{
			ctx.fillStyle="#24383a";ctx.fillRect(x-26,y-25,52,29);ctx.fillStyle="#84948a";ctx.fillRect(x-22,y-24,44,3);ctx.fillStyle="#394c49";ctx.fillRect(x-18,y-19,36,18);ctx.fillStyle=active?"#76ddd0":"#385963";ctx.fillRect(x-13,y-15,26,10);ctx.fillStyle=active?"#b1fff0":"#547a7c";ctx.fillRect(x-8,y-13,16,5);ctx.fillStyle="#73857a";ctx.fillRect(x-23,y+4,46,5);if(active){for(let i=0;i<3;i++){const steam=(state.time*.045+i*14)%30;ctx.globalAlpha=1-steam/35;ctx.fillStyle="#d4eee2";ctx.fillRect(x-7+i*6,y-30-steam,3,5);}ctx.globalAlpha=1;}
		}
		if(Math.abs(x-(player.x-state.camera))<54){ctx.fillStyle="#d3e4dc";ctx.font="8px 'IBM Plex Mono'";ctx.textAlign="center";ctx.fillText(type==="valve"?(active?"PRIMED":"VALVE"):(active?"STERILE":"SEALED TRAY"),x,y-43);}
	}
	function drawLift(x,y,ready){ctx.fillStyle="#293d3d";ctx.fillRect(x-23,y-43,46,47);ctx.fillStyle="#819189";ctx.fillRect(x-19,y-40,38,3);ctx.fillStyle=ready?"#245653":"#202f31";ctx.fillRect(x-15,y-35,30,30);ctx.fillStyle=ready?"#62e8e4":"#526765";ctx.fillRect(x-10,y-31,20,2);ctx.fillRect(x-10,y-4,20,2);ctx.fillStyle=ready?"#d7ad60":"#6c7770";ctx.fillRect(x+12,y-19,2,5);ctx.fillStyle="#a19166";ctx.fillRect(x-25,y+4,50,5);if(ready){ctx.globalAlpha=.15+.1*Math.sin(state.time*.006);ctx.fillStyle="#50e3dc";ctx.fillRect(x-19,y-44,38,49);ctx.globalAlpha=1;}}
	function drawOre(hazard,x){const glow=hazard.active?"#df9654":hazard.warning?"#e7bd69":"#8d6260";ctx.globalAlpha=hazard.active?.75:hazard.warning?.62:.4;ctx.fillStyle=glow;ctx.fillRect(x-6,400,hazard.w+12,32);ctx.globalAlpha=1;ctx.fillStyle="#343c3a";ctx.fillRect(x,407,hazard.w,hazard.h-5);ctx.fillStyle=hazard.active?"#f0aa61":hazard.warning?"#e7bd69":"#59625d";ctx.fillRect(x+4,402,7,4);ctx.fillRect(x+hazard.w-12,404,8,5);ctx.fillStyle="#273432";ctx.fillRect(x+8,411,hazard.w-16,9);if(hazard.active||hazard.warning){ctx.globalAlpha=.7;ctx.fillStyle=hazard.active?"#fdad5d":"#ffe0a2";ctx.fillRect(x+hazard.w/2-2,412,5,5);ctx.globalAlpha=1;}}
	function drawPlayer(x,y){if(player.invulnerable>0&&Math.floor(state.time/75)%2===0)return;const d=1;ctx.fillStyle="#171f20";ctx.fillRect(x+5,y+29,6,5);ctx.fillRect(x+14,y+29,6,5);ctx.fillStyle="#37494a";ctx.fillRect(x+4,y+12,15,17);ctx.fillStyle="#4f99b5";ctx.fillRect(x+7,y+14,11,8);ctx.fillStyle="#67e7df";ctx.fillRect(x+8,y+15,8,3);ctx.fillStyle="#d49a61";ctx.fillRect(x+7,y+3,12,11);ctx.fillStyle="#2b3433";ctx.fillRect(x+5,y+2,15,4);ctx.fillStyle="#e4c69b";ctx.fillRect(x+(player.facing>0?16:7),y+7,2,2);ctx.fillStyle="#77918c";ctx.fillRect(x+2,y+16,4,10);ctx.fillStyle="#e6b365";ctx.fillRect(x+(player.facing>0?19:1),y+19,4,3);ctx.fillRect(x+8,y+30,5,4);ctx.fillRect(x+15,y+30,5,4);}
	function burst(x,y,color,count=9){if(!state.animationsEnabled)return;for(let i=0;i<count;i++){const angle=Math.random()*Math.PI*2,speed=.6+Math.random()*2.2;state.particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-1,life:18+Math.random()*20,max:38,size:2+Math.random()*3,color});}}

	function update(dt){
		if(state.animationsEnabled)state.time+=dt;const data=levelData[state.level],now=performance.now(),elapsed=(now-levelState.startTime)/1000,timerElapsed=(now-levelState.timerStartTime)/1000;
		if(timerElapsed>=levelState.timeLimit){
			$("gameover-copy").textContent=`SHIFT TIME EXPIRED. Retry this sector or restart the level to begin a fresh ${difficulties[state.difficulty].label.toLowerCase()} shift.`;
			sound("gameover");showScreen("gameover-screen");return;
		}
		if(state.level===2){
			const tremor=levelState.tremor;tremor.timer-=dt;
			if(tremor.mode==="idle"&&tremor.timer<=0){tremor.mode="warning";tremor.remaining=2.7;sound("warning");toast("MAGNETIC TREMOR INCOMING — FIND STABLE GROUND");}
			else if(tremor.mode==="warning"){tremor.remaining-=dt;if(tremor.remaining<=0){tremor.mode="active";tremor.remaining=2.5;state.shake=state.shakeEnabled?3:0;sound("hurt");burst(player.x+player.w/2,player.y+16,"#65ddf2",12);}}
			else if(tremor.mode==="active"){tremor.remaining-=dt;if(state.shakeEnabled)state.shake=Math.max(state.shake,1.8);if(tremor.remaining<=0){tremor.mode="idle";tremor.timer=10+Math.random()*4;}}
		}
		if(state.level===4){
			const tremor=levelState.tremor;tremor.timer-=dt;
			if(tremor.mode==="idle"&&tremor.timer<=0){tremor.mode="warning";tremor.remaining=3;sound("warning");toast("CORE TREMOR WARNING — MOVE TO A STABLE PLATFORM");}
			else if(tremor.mode==="warning"){tremor.remaining-=dt;if(tremor.remaining<=0){tremor.mode="active";tremor.remaining=3.2;state.shake=state.shakeEnabled?4:0;sound("hurt");burst(player.x+player.w/2,player.y+14,"#64eaf3",18);}}
			else if(tremor.mode==="active"){tremor.remaining-=dt;if(state.shakeEnabled)state.shake=Math.max(state.shake,2.4);if(tremor.remaining<=0){tremor.mode="idle";tremor.timer=9+Math.random()*4;}}
		}
		if(state.level===3){
			const valveCount=levelState.valves.filter(Boolean).length;
			if(valveCount<4){levelState.pressure=12+valveCount*8;levelState.stable=0;}
			else if(!levelState.stabilized){
				if(levelState.pressureStarted===null)levelState.pressureStarted=elapsed;
				levelState.pressure=54+11*Math.sin((elapsed-levelState.pressureStarted)*Math.PI*2/18);
				if(pressureIsSafe(levelState.pressure))levelState.stable+=dt;else levelState.stable=0;
				if(levelState.stable>=pressureHoldTarget()){levelState.stabilized=true;levelState.pressure=54;completeTask(250);sound("complete");burst(player.x+player.w/2,286,"#64e8dc",24);toast("PRESSURE STABLE — AUTOCLAVE CHAMBERS UNLOCKED");}
				else if(elapsed-levelState.pressureStarted>=27){levelState.valves.fill(false);levelState.pressureStarted=null;levelState.pressure=12;levelState.stable=0;sound("hurt");toast("PRESSURE LOST — VALVES RESET, RETRY THE SEQUENCE");}
			}else levelState.pressure=54;
			const pressureBand=pressureStatus(levelState.pressure);
			if(valveCount===4&&pressureBand!==levelState.pressureBand&&pressureBand!=="SAFE")sound("warning");
			levelState.pressureBand=pressureBand;
		}
		if(state.level===4){
			const nodeCount=levelState.nodes.filter(Boolean).length,valveCount=levelState.valves.filter(Boolean).length;
			if(nodeCount<3){levelState.pressure=10+nodeCount*9;levelState.stable=0;}
			else if(valveCount<4){levelState.pressure=24+valveCount*7;levelState.stable=0;}
			else if(!levelState.stabilized){
				if(levelState.pressureStarted===null)levelState.pressureStarted=elapsed;
				levelState.pressure=54+10*Math.sin((elapsed-levelState.pressureStarted)*Math.PI*2/18);
				if(pressureIsSafe(levelState.pressure))levelState.stable+=dt;else levelState.stable=0;
				if(levelState.stable>=pressureHoldTarget()){levelState.stabilized=true;levelState.pressure=54;completeTask(250);sound("complete");burst(player.x+player.w/2,280,"#64e8dc",32);toast("CORE PRESSURE STABLE — FINAL TRAY UNLOCKED");}
				else if(elapsed-levelState.pressureStarted>=28){levelState.valves.fill(false);levelState.pressureStarted=null;levelState.pressure=28;levelState.stable=0;sound("hurt");toast("CORE PRESSURE LOST — VALVES RESET, RETRY THE SEQUENCE");}
			}else levelState.pressure=54;
			const band=pressureStatus(levelState.pressure);if(valveCount===4&&band!==levelState.pressureBand&&band!=="SAFE")sound("warning");levelState.pressureBand=band;
		}
		for(const mover of levelState.movers){const previous=mover.offset,targetBlend=(state.level===2||state.level===4)&&levelState.tremor.mode==="active"?(state.level===4?1.15:.7):0;mover.tremorBlend+=(targetBlend-mover.tremorBlend)*Math.min(1,dt*1.7);mover.offset=Math.sin(state.time*mover.speed*.001+mover.phase)*mover.range*(1+mover.tremorBlend);if(player.supportPlatform===mover.platform)player.y+=mover.offset-previous;}
		if(state.level===1){
			data.barriers.forEach((barrier,index)=>{const phase=barrierState(barrier,elapsed),prior=levelState.barrierPhases[index];if(prior&&prior!==phase.label&&phase.label==="AMBER")sound("warning");levelState.barrierPhases[index]=phase.label;});
			data.vents.forEach((vent,index)=>{const phase=ventState(vent,elapsed),prior=levelState.ventPhases[index];if(prior&&prior!=="WARNING"&&phase.label==="WARNING")sound("warning");levelState.ventPhases[index]=phase.label;if(phase.label==="STEAM"&&player.invulnerable<=0&&Math.abs(player.x+player.w/2-vent.x)<25&&player.y+player.h>380){player.invulnerable=1250;player.vy=-250;player.x+=player.x<vent.x?-32:32;if(registerStrike("STEAM VENT — MOVE WHEN THE AMBER LIGHT FLASHES"))return;state.shake=state.shakeEnabled?5:0;sound("steam");burst(vent.x,405,"#e9b05d",12);}});
		}
		const left=state.keys.ArrowLeft||state.keys.KeyA||state.touch.left,right=state.keys.ArrowRight||state.keys.KeyD||state.touch.right;
		player.vx=((right?1:0)-(left?1:0))*190;if(player.vx)player.facing=Math.sign(player.vx);
		if((state.keys.Space||state.keys.ArrowUp||state.keys.KeyW||state.touch.jump)&&player.grounded){player.vy=-440;player.grounded=false;player.supportPlatform=null;sound("jump");burst(player.x+11,player.y+31,"#8da99e",4);}
		player.vy=Math.min(player.vy+1050*dt,620);const oldY=player.y,oldX=player.x;let nextX=Math.max(0,Math.min(data.width-player.w,player.x+player.vx*dt));
		if(state.level===1||state.level===4){
			data.barriers.forEach((barrier,index)=>{const nodesReady=state.level!==4||levelState.nodes.filter(Boolean).length>=barrier.nodes,phase=barrierState(barrier,elapsed),blocked=!nodesReady||phase.label==="RED";if(!blocked)return;const crossedRight=player.vx>0&&oldX+player.w<=barrier.x&&nextX+player.w>barrier.x,crossedLeft=player.vx<0&&oldX>=barrier.x&&nextX<barrier.x;if(crossedRight||crossedLeft){nextX=crossedRight?barrier.x-player.w:barrier.x;player.vx=0;if(!nodesReady)toast(`GATE ${String.fromCharCode(65+index)} LOCKED — RESTORE ${barrier.nodes} ENERGY NODE${barrier.nodes>1?"S":""}`);else{sound("barrier");toast(`GATE ${String.fromCharCode(65+index)} ACTIVE — WAIT FOR CYAN`);}}});
		}
		player.x=nextX;player.y+=player.vy*dt;player.grounded=false;player.supportPlatform=null;
		const center=player.x+player.w/2,inGap=(data.gaps||[]).some(([start,end])=>center>start&&center<end);
		if(player.y+player.h>=426&&!inGap){player.y=426-player.h;player.vy=0;player.grounded=true;}
		data.platforms.forEach(([px,baseY,pw],index)=>{const mover=levelState.movers.find(item=>item.platform===index),py=baseY+(mover?mover.offset:0);if(player.vy>=0&&oldY+player.h<=py+3&&player.y+player.h>=py&&player.x+player.w>px&&player.x<px+pw){player.y=py-player.h;player.vy=0;player.grounded=true;player.supportPlatform=mover?index:null;}});
		if(player.grounded&&player.vx!==0){state.footstepTimer-=dt;if(state.footstepTimer<=0){sound("move");state.footstepTimer=.34;}}else state.footstepTimer=0;
		if(player.y>H+30){if(state.level===2||state.level===4){player.x=data.checkpoints[levelState.checkpoint]+30;state.camera=Math.max(0,player.x-W*.36);}else player.x=Math.max(50,player.x-130);player.y=330;player.vy=-100;player.invulnerable=700;player.supportPlatform=null;state.deaths++;if(registerStrike("LOST FOOTING — CHECKPOINT RESTORED"))return;}
		if(player.invulnerable>0)player.invulnerable-=dt*1000;
		levelState.pulse=data.pulse?Math.sin(elapsed*(1.15+data.pulse*.21)):0;
		for(const hazard of levelState.hazards){
			if(state.level===2||state.level===4){const pulse=(elapsed+hazard.phase)%(state.level===4?8.2:7.5),wasWarning=hazard.warning,warningStart=state.level===4?4.7:4.2,activeStart=state.level===4?5.9:5.3,activeEnd=state.level===4?7.3:6.7;hazard.warning=pulse>=warningStart&&pulse<activeStart;hazard.active=pulse>=activeStart&&pulse<activeEnd;if(hazard.warning&&!wasWarning)sound("warning");}
			else hazard.active=levelState.pulse>(.55-data.pulse*.06);
			const px=player.x+player.w/2,py=player.y+player.h,nearX=Math.abs(px-(hazard.x+hazard.w/2))<(hazard.w/2+12);
			if(nearX&&py>398&&player.y<hazard.y+hazard.h&&hazard.active&&player.invulnerable<=0){player.vx=0;player.vy=-265;player.x+=px<hazard.x?-28:28;player.invulnerable=1100;if(registerStrike(state.level===2||state.level===4?"MAGNETIC ORE ACTIVE — CLEAR THE VEIN":"MAGNETIC SURGE — KEEP CLEAR OF THE VEIN"))return;state.shake=state.shakeEnabled?6:0;sound("hurt");burst(px,player.y+18,state.level===2||state.level===4?"#62dff3":"#f1a454",13);}
		}
		if(state.level===2||state.level===4){
			for(const crystal of levelState.crystals){if(!crystal.collected&&Math.abs(player.x+player.w/2-crystal.x)<24&&player.y<420){crystal.collected=true;state.campaignCrystals++;completeTask(100);sound("collect");burst(crystal.x,386,"#64eaf3",17);toast(`MAGNETIC CRYSTAL RECOVERED — ${levelState.crystals.filter(item=>item.collected).length}/3`);updateHud();}}
			for(let index=1;index<data.checkpoints.length;index++){if(player.x>=data.checkpoints[index]&&levelState.checkpoint<index){levelState.checkpoint=index;toast(`${state.level===4?"CORE":"MAGNETIC"} CHECKPOINT ${index+1} SECURED`);}}
		}
		if(levelState.process){levelState.process.elapsed+=dt;levelState.process.progress=(levelState.process.elapsed%4)/4;if(levelState.process.elapsed>10){levelState.process=null;toast("TRAY CYCLE MISSED — START A FRESH TIMING RUN");}}
		const target=Math.max(0,Math.min(data.width-W,player.x-W*.36));state.camera+=(target-state.camera)*Math.min(1,dt*7);
		if(state.keys.KeyE||state.touch.interact){state.keys.KeyE=false;state.touch.interact=false;interact();}
		if(player.x+player.w>=data.exit-17){if(missionComplete(state.level))finishLevel();else if(performance.now()-levelState.lastWarning>1800){toast("LIFT INTERLOCKED — COMPLETE THE SHIFT DIRECTIVES");levelState.lastWarning=performance.now();}}
		state.shake*=Math.max(0,1-dt*18);$("interaction-prompt").textContent=nearInteractable()?"[ E ]  INTERACT":"";
		levelState.hudTimer+=dt;if(levelState.hudTimer>.15){updateHud();levelState.hudTimer=0;}
		const oxy=10-Math.min(6,Math.floor(elapsed/55));document.querySelectorAll(".oxygen-meter i").forEach((el,i)=>el.style.background=i<oxy?"#39bbb4":"#152a2d");
	}
	function missionComplete(index){if(index===1)return levelState.trays.length===2&&levelState.trays.every(Boolean);if(index===2)return levelState.nodes.length===3&&levelState.nodes.every(Boolean)&&levelState.autoclave;if(index===3)return levelState.valves.length===4&&levelState.valves.every(Boolean)&&levelState.stabilized&&levelState.trays.length===3&&levelState.trays.every(Boolean);if(index===4)return levelState.nodes.length===3&&levelState.nodes.every(Boolean)&&levelState.valves.length===4&&levelState.valves.every(Boolean)&&levelState.stabilized&&levelState.trays.length===1&&levelState.trays[0];return levelState.valve&&levelState.tray;}
	function registerStrike(message){levelState.hits++;if(levelState.hits>=3){$("gameover-copy").textContent="Three strikes. Your secured checkpoint is still available.";state.running=false;sound("gameover");showScreen("gameover-screen");return true;}toast(message);return false;}
	function retryCheckpoint(){const data=levelData[state.level];player.x=(data.checkpoints?.[levelState.checkpoint]??0)+30;player.y=390;player.vx=0;player.vy=0;player.invulnerable=1600;player.supportPlatform=null;levelState.hits=0;levelState.timerStartTime=performance.now();levelState.timerStarted=true;state.camera=Math.max(0,player.x-W*.36);showScreen("game-screen");toast("CHECKPOINT RESTORED — KEEP MOVING");}
	function nearInteractable(){
		const data=levelData[state.level],x=player.x+player.w/2;
		if(state.level===1){const machine=data.autoclaves.findIndex((spot,index)=>!levelState.autoclaves[index]&&(index===0||levelState.trays[index-1])&&Math.abs(x-spot)<55);const tray=data.trays.findIndex((spot,index)=>levelState.autoclaves[index]&&!levelState.trays[index]&&Math.abs(x-spot)<55);return machine>=0||tray>=0;}
		if(state.level===2){const node=data.nodes.some((spot,index)=>!levelState.nodes[index]&&Math.abs(x-spot)<55);return node||levelState.nodes.every(Boolean)&&!levelState.autoclave&&Math.abs(x-data.autoclave)<60;}
		if(state.level===3){const valve=levelState.valves.some((active,index)=>!active&&Math.abs(x-data.valves[index])<55);if(valve)return true;if(!levelState.stabilized)return false;const trayIndex=levelState.trays.findIndex((done)=>!done);return trayIndex>=0&&(Math.abs(x-data.machines[trayIndex])<54||levelState.machines[trayIndex]&&Math.abs(x-data.trays[trayIndex])<54);}
		if(state.level===4){const node=data.nodes.some((spot,index)=>!levelState.nodes[index]&&Math.abs(x-spot)<55);if(node)return true;if(!levelState.nodes.every(Boolean))return false;if(levelState.valves.some((active,index)=>!active&&Math.abs(x-data.valves[index])<55))return true;return levelState.stabilized&&!levelState.trays[0]&&Math.abs(x-data.tray[0])<58;}
		return(!levelState.valve&&Math.abs(x-data.valve[0])<50)||(!levelState.tray&&Math.abs(x-data.tray[0])<50);
	}
	function interact(){
		const data=levelData[state.level],x=player.x+player.w/2;
		if(state.level===1){
			const machine=data.autoclaves.findIndex((spot,index)=>!levelState.autoclaves[index]&&(index===0||levelState.trays[index-1])&&Math.abs(x-spot)<55);
			if(machine>=0){levelState.autoclaves[machine]=true;completeTask(100);updateHud();sound("interact");burst(data.autoclaves[machine],375,"#72e9dc",18);toast(`AUTOCLAVE ${machine+1} PRIMED — LOCATE TRAY ${machine+1}`);return;}
			const tray=data.trays.findIndex((spot,index)=>!levelState.trays[index]&&Math.abs(x-spot)<55);
			if(tray>=0){if(!levelState.autoclaves[tray]){toast(`TRAY ${tray+1} INTERLOCKED — PRIME AUTOCLAVE ${tray+1}`);return;}if(!levelState.process){levelState.process={index:tray,elapsed:0,progress:0};updateHud();sound("interact");toast(`TRAY ${tray+1} CYCLE STARTED — PRESS E IN THE CYAN WINDOW`);return;}if(levelState.process.index===tray){if(trayTimingIsSafe(tray,levelState.process.progress)){levelState.trays[tray]=true;levelState.process=null;completeTask(150);updateHud();sound("complete");burst(data.trays[tray],380,"#b3fff0",24);toast(`TRAY ${tray+1} STERILIZED — AUTOCLAVE ${tray+1} VERIFIED`);}else{levelState.process={index:tray,elapsed:0,progress:0};sound("hurt");toast("TIMING MISSED — TRAY RESET, TRY AGAIN");}return;}}
			toast("NO SERVICE PANEL IN RANGE");return;
		}
		if(state.level===2){
			const node=data.nodes.findIndex((spot,index)=>!levelState.nodes[index]&&Math.abs(x-spot)<55);
			if(node>=0){
				if(!levelState.crystals[node].collected){toast(`NODE ${node+1} UNPOWERED — RECOVER ITS MAGNETIC CRYSTAL`);return;}
				levelState.nodes[node]=true;completeTask(150);updateHud();sound("complete");burst(data.nodes[node],378,"#6cecf1",22);toast(`ENERGY NODE 0${node+1} ONLINE`);return;
			}
			if(levelState.nodes.every(Boolean)&&!levelState.autoclave&&Math.abs(x-data.autoclave)<60){levelState.autoclave=true;completeTask(250);updateHud();sound("complete");burst(data.autoclave,375,"#62e8e4",30);toast("AUTOCLAVE CONTROL ROOM RESTORED — LIFT RELEASED");return;}
			toast("NO SERVICE PANEL IN RANGE");return;
		}
		if(state.level===3){
			const valveIndex=levelState.valves.findIndex((active,index)=>!active&&Math.abs(x-data.valves[index])<55);
			if(valveIndex>=0){levelState.valves[valveIndex]=true;levelState.pressure=12+levelState.valves.filter(Boolean).length*8;completeTask(100);updateHud();sound("interact");burst(data.valves[valveIndex],375,"#e9b55e",15);toast(`PRESSURE VALVE 0${valveIndex+1} ENGAGED`);if(levelState.valves.every(Boolean)){levelState.pressureStarted=(performance.now()-levelState.startTime)/1000;levelState.pressure=54;toast("ALL VALVES OPEN — HOLD THE NEEDLE IN THE SAFE BAND");}return;}
			if(!levelState.stabilized){toast(levelState.valves.every(Boolean)?"HOLD THE INDICATOR IN THE CYAN SAFE ZONE":"ACTIVATE ALL FOUR PRESSURE VALVES FIRST");return;}
			const trayIndex=levelState.trays.findIndex((done)=>!done);
			if(trayIndex>=0&&Math.abs(x-data.machines[trayIndex])<54&&!levelState.machines[trayIndex]){levelState.machines[trayIndex]=true;completeTask(100);updateHud();sound("interact");burst(data.machines[trayIndex],377,"#6ce8dc",16);toast(`AUTOCLAVE ${trayIndex+1} LINKED — LOAD TRAY 0${trayIndex+1}`);return;}
			if(trayIndex>=0&&Math.abs(x-data.trays[trayIndex])<54){if(!levelState.machines[trayIndex]){toast(`TRAY 0${trayIndex+1} SEALED — LINK AUTOCLAVE ${trayIndex+1} FIRST`);return;}if(!levelState.process){levelState.process={index:trayIndex,elapsed:0,progress:0};updateHud();sound("interact");toast(`TRAY 0${trayIndex+1} CYCLE STARTED — HIT THE CYAN WINDOW`);return;}if(levelState.process.index===trayIndex){if(trayTimingIsSafe(trayIndex,levelState.process.progress)){levelState.trays[trayIndex]=true;levelState.process=null;completeTask(150);updateHud();sound("complete");burst(data.trays[trayIndex],380,"#b8fff0",24);toast(`TRAY 0${trayIndex+1} STERILIZED — CYCLE VERIFIED`);}else{levelState.process={index:trayIndex,elapsed:0,progress:0};sound("hurt");toast("TIMING MISSED — THIS TRAY RESET, RETRY THE CYCLE");}return;}}
			toast("NO ACTIVE SERVICE PANEL IN RANGE");return;
		}
		if(state.level===4){
			const node=data.nodes.findIndex((spot,index)=>!levelState.nodes[index]&&Math.abs(x-spot)<55);
			if(node>=0){if(!levelState.crystals[node].collected){toast(`CORE NODE ${node+1} UNPOWERED — RECOVER ITS COBALT CRYSTAL`);return;}levelState.nodes[node]=true;completeTask(250);updateHud();sound("complete");burst(data.nodes[node],378,"#6cecf1",28);toast(`CORE ENERGY NODE 0${node+1} RESTORED`);return;}
			if(!levelState.nodes.every(Boolean)){toast("RESTORE ALL THREE ENERGY NODES BEFORE OPENING THE CORE VALVES");return;}
			const valveIndex=levelState.valves.findIndex((active,index)=>!active&&Math.abs(x-data.valves[index])<55);
			if(valveIndex>=0){levelState.valves[valveIndex]=true;levelState.pressure=22+valveIndex*9;completeTask(100);updateHud();sound("interact");burst(data.valves[valveIndex],375,"#efb85e",18);toast(`CORE VALVE 0${valveIndex+1} ENGAGED`);if(levelState.valves.every(Boolean)){levelState.pressureStarted=null;levelState.pressure=54;toast("ALL FOUR VALVES LINKED — HOLD THE PRESSURE IN SAFE");}return;}
			if(!levelState.valves.every(Boolean)){toast("ACTIVATE ALL FOUR CORE VALVES FIRST");return;}
			if(!levelState.stabilized){toast("CORE ARRAY UNSTABLE — HOLD THE PRESSURE IN THE SAFE BAND");return;}
			if(!levelState.trays[0]&&Math.abs(x-data.tray[0])<58){
				if(!levelState.process){levelState.process={index:0,elapsed:0,progress:0};updateHud();sound("interact");toast("FINAL TRAY CYCLE STARTED — PRESS E IN THE CYAN WINDOW");return;}
				if(trayTimingIsSafe(0,levelState.process.progress)){levelState.trays[0]=true;levelState.process=null;completeTask(500);updateHud();sound("complete");burst(data.tray[0],380,"#d5fff5",32);toast("FINAL STERILIZATION VERIFIED — CORE ARRAY RESTORED");}
				else{levelState.process={index:0,elapsed:0,progress:0};sound("hurt");toast("TIMING MISSED — FINAL TRAY RESET, RETRY THE CYCLE");}
				return;
			}
			toast("NO ACTIVE CORE CONTROL IN RANGE");return;
		}
		if(!levelState.valve&&Math.abs(x-data.valve[0])<52){levelState.valve=true;completeTask(100);updateHud();sound("interact");burst(data.valve[0],380,"#60e8df",16);toast("PRESSURE VALVE PRIMED — LINE STABLE");return;}
		if(!levelState.tray&&Math.abs(x-data.tray[0])<52){if(!levelState.valve){toast("TRAY SEALED — PRIME THE PRESSURE VALVE FIRST");return;}levelState.tray=true;completeTask(150);updateHud();sound("interact");burst(data.tray[0],382,"#b3fff0",20);toast("STERILIZATION COMPLETE — LIFT RELEASED");return;}
		toast("NO SERVICE PANEL IN RANGE");
	}
	function finishLevel(){
		if(!levelState||levelState.completionHandled)return;
		levelState.completionHandled=true;
		state.running=false;state.completed++;awardScore(1000);
		const scoreEarned=state.score-levelState.scoreAtStart;
		state.unlocked=Math.max(state.unlocked,Math.min(levelData.length,state.level+2));
		writeStoredValue("cam-unlocked",state.unlocked);sound("levelComplete");
		const last=state.level===levelData.length-1,elapsed=Math.floor((performance.now()-levelState.startTime)/1000);
		const rating=levelState.hits===0?3:levelState.hits===1?2:1,stars="★".repeat(rating)+"☆".repeat(3-rating);
		if(last){
			$("victory-stats").innerHTML=`<div>SCORE EARNED<br><strong>+${scoreEarned.toLocaleString()}</strong></div><div>FINAL SCORE<br><strong>${state.score.toLocaleString()}</strong></div><div>DEPTH CLEARED<br><strong>${String(state.level+1).padStart(2,"0")} / 05</strong></div><div>CRYSTALS<br><strong>${state.campaignCrystals}</strong></div><div>SHIFT TIME<br><strong>${elapsed}s</strong></div>`;
			$("victory-stars").textContent=stars;$("victory-stars").setAttribute("aria-label",`${rating} out of 3 stars`);
			state.shake=state.shakeEnabled?8:0;burst(levelData[state.level].array,375,"#72f3ed",64);showScreen("victory-screen");return;
		}
		$("result-kicker").textContent=`LEVEL ${String(state.level+1).padStart(2,"0")} / REPORT COMPLETE`;
		$("result-title").innerHTML="LEVEL<br><span>COMPLETE.</span>";
		$("result-copy").textContent="Sector secured. Your next descent is authorized.";
		$("result-final-score").textContent=state.score.toLocaleString();
		$("result-stats").innerHTML=`<div>SCORE EARNED<br><strong>+${scoreEarned.toLocaleString()}</strong></div><div>ORE STRIKES<br><strong>${levelState.hits}</strong></div><div>DEPTH CLEARED<br><strong>${String(state.level+1).padStart(2,"0")} / 05</strong></div><div>SHIFT TIME<br><strong>${elapsed}s</strong></div>`;
		$("result-stars").textContent=stars;$("result-stars").setAttribute("aria-label",`${rating} out of 3 stars`);
		$("result-button").innerHTML='<span>NEXT LEVEL</span><span class="button-arrow">↗</span>';
		$("result-button").onclick=()=>startLevel(state.level+1);showScreen("result-screen");
	}
	function render(){ctx.save();if(state.animationsEnabled&&!state.paused&&state.shake>0&&state.shakeEnabled)ctx.translate((Math.random()-.5)*state.shake,(Math.random()-.5)*state.shake);drawBackground();if(["game-screen","pause-screen","result-screen","victory-screen","gameover-screen"].includes(state.screen)&&levelState)drawWorld();ctx.restore();}
	function frame(now){const dt=Math.min(.034,(now-state.lastFrame)/1000||0);state.lastFrame=now;if(state.running&&!state.paused)update(dt);else if(!state.paused){if(state.animationsEnabled)state.time+=dt*1000;if(state.screen==="menu-screen"&&state.animationsEnabled)state.camera+=dt*9;}if(!state.paused)render();requestAnimationFrame(frame);}

	function syncLandscapeViewport(){
		const viewport=window.visualViewport,width=Math.max(1,viewport?.width||window.innerWidth),height=Math.max(1,viewport?.height||window.innerHeight),portrait=height>width;
		const root=document.documentElement,shellWidth=portrait?height:width,frameHeight=portrait?width:height,contentWidth=Math.min(shellWidth,frameHeight*W/H),contentHeight=contentWidth*H/W;
		root.style.setProperty("--viewport-width",`${width}px`);root.style.setProperty("--viewport-height",`${height}px`);root.style.setProperty("--game-content-width",`${contentWidth}px`);root.style.setProperty("--game-content-height",`${contentHeight}px`);
	}
	function initAmbient(){state.ambient=Array.from({length:42},(_,i)=>({x:Math.random()*W,y:Math.random()*H,size:Math.random()<.2?2:1,speed:.08+Math.random()*.28,alpha:.12+Math.random()*.35,phase:i,color:Math.random()<.25?"#61dfd6":"#d4ba81"}));}
	function toggleSetting(button,key){
		state[key]=!state[key];button.classList.toggle("is-on",state[key]);button.setAttribute("aria-checked",String(state[key]));persistSetting(key);
		if(key==="animationsEnabled"){document.documentElement.classList.toggle("animations-disabled",!state.animationsEnabled);if(!state.animationsEnabled)state.particles.length=0;}
		if(key==="musicEnabled"&&state.audio?.lowGain){const gain=state.musicEnabled?.22:0;state.audio.lowGain.gain.setTargetAtTime(gain,state.audio.ctx.currentTime,.08);state.audio.noiseGain.gain.setTargetAtTime(state.musicEnabled?.18:0,state.audio.ctx.currentTime,.08);}
		if(state[key]&&(key==="musicEnabled"||key==="effectsEnabled"))ensureAudio();
		updateSoundButton();
	}
	function updateSoundButton(){const button=$("sound-button");button.textContent=state.effectsEnabled?"♫":"♪";button.setAttribute("aria-pressed",String(state.effectsEnabled));button.setAttribute("aria-label",state.effectsEnabled?"Turn sound effects off":"Turn sound effects on");button.title=`Sound effects ${state.effectsEnabled?"on":"off"}`;}
	$("play-button").addEventListener("click",()=>{startLevel(0);if(!readStoredValue("cam-tutorial-seen"))showScreen("tutorial-screen");});$("guide-start-button").addEventListener("click",()=>{$("play-button").click();helpOpener=null;$($("tutorial-screen").classList.contains("is-visible")?"tutorial-start":"pause-button").focus();});$("tutorial-start").addEventListener("click",()=>{writeStoredValue("cam-tutorial-seen","1");showScreen("game-screen");});$("tutorial-skip").addEventListener("click",()=>{writeStoredValue("cam-tutorial-seen","1");showScreen("game-screen");});$("levels-button").addEventListener("click",openLevels);$("how-button").addEventListener("click",openHelp);$("help-hud-button").addEventListener("click",openHelp);$("pause-help-button").addEventListener("click",openHelp);$("help-close-button").addEventListener("click",closeHelp);$("how-screen").addEventListener("click",(event)=>{if(event.target===$("how-screen"))closeHelp();});$("how-screen").addEventListener("keydown",(event)=>{if(event.key!=="Tab")return;const buttons=$("how-screen").querySelectorAll("button:not([disabled])"),first=buttons[0],last=buttons[buttons.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}});$("settings-button").addEventListener("click",()=>showScreen("settings-screen"));$("exit-button").addEventListener("click",()=>toast("SHIFT LOGGED — YOU CAN CLOSE THIS WINDOW"));$("home-button").addEventListener("click",(event)=>{event.preventDefault();showScreen("menu-screen");});
	document.querySelectorAll("[data-close]").forEach((button)=>button.addEventListener("click",()=>showScreen("menu-screen")));
	$("pause-button").addEventListener("click",pauseGame);$("resume-button").addEventListener("click",resumeGame);$("restart-button").addEventListener("click",()=>{startLevel(state.level);$("pause-button").focus();});$("return-menu-button").addEventListener("click",()=>{showScreen("menu-screen");$("play-button").focus();});
	$("checkpoint-retry-button").addEventListener("click",retryCheckpoint);$("level-restart-button").addEventListener("click",()=>startLevel(state.level));$("restart-game-button").addEventListener("click",()=>startLevel(0));$("gameover-menu-button").addEventListener("click",()=>showScreen("menu-screen"));$("play-again-button").addEventListener("click",()=>startLevel(0));$("victory-menu-button").addEventListener("click",()=>showScreen("menu-screen"));
	$("result-replay-button").addEventListener("click",()=>startLevel(state.level));$("result-menu-button").addEventListener("click",()=>{showScreen("menu-screen");$("play-button").focus();});$("victory-replay-button").addEventListener("click",()=>startLevel(state.level));
	$("music-toggle").addEventListener("click",()=>toggleSetting($("music-toggle"),"musicEnabled"));$("effects-toggle").addEventListener("click",()=>toggleSetting($("effects-toggle"),"effectsEnabled"));$("sound-button").addEventListener("click",()=>toggleSetting($("effects-toggle"),"effectsEnabled"));$("shake-toggle").addEventListener("click",()=>toggleSetting($("shake-toggle"),"shakeEnabled"));$("animations-toggle").addEventListener("click",()=>toggleSetting($("animations-toggle"),"animationsEnabled"));
	$("volume-slider").addEventListener("input",()=>{state.volume=Number($("volume-slider").value);writeStoredValue("cam-volume",state.volume);applyVolume();});
	$("brightness-slider").addEventListener("input",()=>{state.brightness=Number($("brightness-slider").value);writeStoredValue("cam-brightness",state.brightness);applyBrightness();});
	document.addEventListener("click", (event) => { if (event.target instanceof Element && event.target.closest("#menu-screen button, .overlay-screen button, .hud-icon, #sound-button, #home-button")) sound("menu"); }, true);
	document.querySelectorAll("[data-difficulty]").forEach((button) => button.addEventListener("click", () => selectDifficulty(button.dataset.difficulty)));
	selectDifficulty(initialDifficulty);
	createMuteControl();createProgressControl();applyVolume();applyBrightness();syncSettingToggles();
	updateSoundButton();
	window.addEventListener("keydown",(event)=>{if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(event.code))event.preventDefault();if(event.code==="Escape"){if(state.screen==="how-screen")closeHelp();else if(state.screen==="game-screen")pauseGame();else if(state.screen==="pause-screen")resumeGame();else if(state.screen!=="menu-screen")showScreen("menu-screen");return;}if(state.paused)return;state.keys[event.code]=true;if(event.code==="KeyE"&&state.running){state.keys.KeyE=true;}});
	window.addEventListener("keyup",(event)=>{state.keys[event.code]=false;});
	document.querySelectorAll("[data-control]").forEach((button)=>{const control=button.dataset.control;button.addEventListener("pointerdown",(event)=>{event.preventDefault();button.setPointerCapture(event.pointerId);state.touch[control]=true;});["pointerup","pointercancel","lostpointercapture"].forEach((name)=>button.addEventListener(name,()=>state.touch[control]=false));});
	syncLandscapeViewport();window.addEventListener("resize",syncLandscapeViewport);window.visualViewport?.addEventListener("resize",syncLandscapeViewport);window.screen.orientation?.addEventListener("change",syncLandscapeViewport);
	initAmbient();requestAnimationFrame(frame);
})();
