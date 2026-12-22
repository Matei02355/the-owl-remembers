// Opt-in local generation. A worker keeps inference off the game's render thread.
// Only the model and runtime are fetched. Chat data is never submitted to a server.
let writer
self.onmessage = async ({ data }) => {
  try {
    if (data.kind === 'load') {
      const { pipeline, env } =
        await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js')
      env.allowLocalModels = false
      env.backends.onnx.wasm.numThreads = 1
      writer = await pipeline('text-generation', 'HuggingFaceTB/SmolLM2-135M-Instruct', {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: (p) => {
          if (p.status === 'progress' && p.file?.endsWith('.onnx'))
            postMessage({ kind: 'progress', percent: Math.round(p.progress || 0) })
        },
      })
      postMessage({ kind: 'ready' })
      return
    }
    const answer = await writer(
      [
        {
          role: 'system',
          content:
            'You are Bit, a tiny friendly maintenance robot in a night shift video game. Reply briefly in one or two sentences. You can chat but cannot perform actions.',
        },
        ...data.messages,
      ],
      { max_new_tokens: 64, do_sample: false, repetition_penalty: 1.13 }
    )
    let text = answer[0].generated_text.at(-1).content.trim()
    const end = Math.max(text.lastIndexOf('.'), text.lastIndexOf('?'), text.lastIndexOf('!'))
    if (end > 6) text = text.slice(0, end + 1)
    postMessage({ kind: 'line', text })
  } catch (err) {
    postMessage({ kind: 'failure', reason: err.message })
  }
}
