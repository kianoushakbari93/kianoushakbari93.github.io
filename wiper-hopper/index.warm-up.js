// Prepares every shader of the game while the engine is still on its way. Godot prepares them one by one
// and waits for each, which takes an iPad 7 seconds on a first visit. All at once takes it 2, and the
// browser then remembers them. tools/add_warm_up.mjs puts this in the exported page, with the shaders.
//
// This only saves time. If anything here fails, Godot prepares the shaders itself.
(async () => {
	const gl = document.createElement('canvas').getContext('webgl2');
	const parallel = gl?.getExtension('KHR_parallel_shader_compile');
	// Older phones prepare one at a time whatever we ask. Then this would only be in Godot's way: it made
	// a Note 8 open 7 seconds later, and a Samsung S23 Ultra 3.
	if (!parallel) {
		return;
	}
	const { lines, programs } = await (await fetch('index.shaders.json')).json();
	// Some shaders need these, and Godot switches them all on too.
	gl.getSupportedExtensions().forEach((name) => gl.getExtension(name));
	const text = (runs) => runs.map(([first, count]) => lines.slice(first, first + count).join('\n')).join('\n');
	// Phones start with reduced effects. What only the full effects need would be in the way of the rest there.
	const isPhone = /iPhone|iPad|iPod|Android/.test(navigator.userAgent);
	const needed = programs.filter(({ isForPhones }) => isForPhones || !isPhone);
	const prepared = needed.map(({ vertex, fragment, attributes, varyings }) => {
		const program = gl.createProgram();
		for (const [type, runs] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
			const shader = gl.createShader(type);
			gl.shaderSource(shader, text(runs));
			gl.compileShader(shader);
			gl.attachShader(program, shader);
		}
		attributes.forEach(([place, name]) => gl.bindAttribLocation(program, place, name));
		if (varyings) {
			gl.transformFeedbackVaryings(program, ...varyings);
		}
		gl.linkProgram(program);
		return program;
	});

	// Phones allow only a few of these contexts, so give this one back once everything is ready. Asking
	// whether a program works would wait for it, so this asks whether it is done.
	const finish = () => {
		if (prepared.every((program) => gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))) {
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		} else {
			setTimeout(finish, 200);
		}
	};
	finish();
})().catch((problem) => console.info(`The shaders were not prepared early: ${problem}`));
