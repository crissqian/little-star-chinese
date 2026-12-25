const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  // 【已停用】语音链路走方案 C：只录音 + 家长手动批改，不做自动转写。
  // 这个函数从未部署过，且需要 OPENAI_API_KEY 与音频出境。
  // 现在显式返回 501，避免任何误调用被当成"服务坏了"。
  // 将来若要做（方案 B：国内 ASR + 备案域名），从这里恢复。
  return new Response(
    JSON.stringify({
      disabled: true,
      reason: "transcription disabled (plan C: record only, parent reviews)",
    }),
    { status: 501, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );

  try {
    const { audioUrl, audioBase64, mime, language } = await req.json();

    if (!audioUrl && !audioBase64) {
      return new Response(
        JSON.stringify({ error: "Missing audioUrl" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey) {
      return new Response(
        JSON.stringify({ error: "Transcription service not configured. Please type instead." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    let audioBlob: Blob;
    if (audioBase64) {
      if (typeof audioBase64 !== "string" || audioBase64.length > 7_000_000) {
        return new Response(JSON.stringify({ error: "Audio is too large" }), {
          status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const bytes = Uint8Array.from(atob(audioBase64), (c) => c.charCodeAt(0));
      const allowedMime = ["audio/webm", "audio/mp4", "audio/ogg", "audio/mpeg", "audio/wav"];
      const audioType = allowedMime.includes(mime) ? mime : "audio/webm";
      audioBlob = new Blob([bytes.buffer as ArrayBuffer], { type: audioType });
    } else {
      const audioResp = await fetch(audioUrl);
      if (!audioResp.ok) {
        return new Response(JSON.stringify({ error: "Failed to fetch audio file" }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      audioBlob = await audioResp.blob();
    }

    const formData = new FormData();
    const extension = audioBlob.type === "audio/mp4" ? "m4a" : audioBlob.type === "audio/ogg" ? "ogg" : "webm";
    formData.append("file", audioBlob, `audio.${extension}`);
    formData.append("model", "whisper-1");
    formData.append("language", language || "zh");

    const whisperResp = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiKey}`,
      },
      body: formData,
    });

    if (!whisperResp.ok) {
      return new Response(
        JSON.stringify({ error: `Whisper API error: ${whisperResp.status}` }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const whisperData = await whisperResp.json();
    const transcript = whisperData.text || "";

    return new Response(
      JSON.stringify({ transcript }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Transcription failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
