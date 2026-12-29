// Leaves out the shaders that Godot prepares but never draws with. Of everything that has a 3D material it first
// prepares four that can still do fog, and then more without fog for the drawing itself. This game has no fog, so
// those four only cost time: on a phone they are more than half of all shaders. Here the browser gets an empty
// shader instead, which is ready at once. Nothing else changes for Godot.
//
// It has to run before the engine starts. tools/add_warm_up.mjs puts it in the exported page, and stops if the
// game does draw with one of them.
(() => {
	const gl = globalThis.WebGL2RenderingContext?.prototype;
	if (!gl) {
		return;
	}
	const empty = {
		[gl.VERTEX_SHADER]: '#version 300 es\nvoid main() { gl_Position = vec4(0.0); }\n',
		[gl.FRAGMENT_SHADER]: '#version 300 es\nvoid main() {}\n',
	};
	const canStillDoFog = (source) => source.includes('scene_data_block') && !source.includes('\n#define DISABLE_FOG\n');
	const kinds = new WeakMap();
	const { createShader, shaderSource } = gl;
	gl.createShader = function (kind) {
		const shader = createShader.call(this, kind);
		// A browser that has lost its graphics gives nothing back.
		if (shader) {
			kinds.set(shader, kind);
		}
		return shader;
	};
	gl.shaderSource = function (shader, source) {
		shaderSource.call(this, shader, canStillDoFog(source) ? empty[kinds.get(shader)] : source);
	};
})();
