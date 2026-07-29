(() => {
  const config = {
    baseUrl: "",
    useMocks: true,
  };

  async function request(path, options = {}) {
    if (config.useMocks) {
      throw new Error("mock_adapter_handles_this_request");
    }
    const response = await fetch(`${config.baseUrl}${path}`, {
      headers: { "Content-Type": "application/json", ...options.headers },
      ...options,
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "request_failed");
    return body;
  }

  async function frameworkRequest(path, options = {}) {
    const response = await fetch(`${config.baseUrl}${path}`, {
      headers: { "Content-Type": "application/json", ...options.headers },
      ...options,
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "request_failed");
    return body;
  }

  window.ResearchAPI = {
    config,
    health: () => request("/api/health"),
    createStudy: (payload) =>
      request("/api/studies", { method: "POST", body: JSON.stringify(payload) }),
    updateStudy: (id, payload) =>
      request(`/api/studies/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
    generateGuide: (id) =>
      request(`/api/studies/${id}/guide/generate`, { method: "POST" }),
    publishGuide: (id) =>
      request(`/api/studies/${id}/guide/publish`, { method: "POST" }),
    createParticipantLink: (id) =>
      request(`/api/studies/${id}/participant-links`, { method: "POST" }),
    submitConsent: (token, payload) =>
      request(`/api/participant-links/${token}/consent`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    createSession: (payload) =>
      request("/api/sessions", { method: "POST", body: JSON.stringify(payload) }),
    submitAnswer: (id, transcript) =>
      request(`/api/sessions/${id}/answers`, {
        method: "POST",
        body: JSON.stringify({ final_transcript: transcript }),
      }),
    reviewProbe: (id, payload) =>
      request(`/api/sessions/${id}/reviews`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    analyzeSession: (id) =>
      request(`/api/sessions/${id}/analysis`, { method: "POST" }),
    createReport: (id) =>
      request(`/api/studies/${id}/reports`, { method: "POST" }),
    getEvaluationFramework: () =>
      frameworkRequest("/api/evaluation-framework"),
    validateReportBundle: (payload) =>
      frameworkRequest("/api/evaluation-framework/validate", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  };
})();
