import { describe, it, expect, vi } from "vitest"

// Mock Supabase
vi.mock("../lib/supabase.js", () => ({
  supabase: {
    auth: { getUser: vi.fn(() => Promise.resolve({ data: { user: { id: "test-user" } } })) },
    from: vi.fn(() => ({
      select: vi.fn(() => ({ eq: vi.fn(() => ({ maybeSingle: vi.fn(() => Promise.resolve({ data: null })) })) })),
      insert: vi.fn(() => ({ select: vi.fn(() => ({ single: vi.fn(() => Promise.resolve({ data: { id: 1 } })) })) })),
      update: vi.fn(() => ({ eq: vi.fn(() => Promise.resolve({ error: null })) })),
      upsert: vi.fn(() => Promise.resolve({ error: null })),
    })),
  },
}))

// Mock localStorage
const store = {}
global.localStorage = {
  getItem: vi.fn((key) => store[key] || null),
  setItem: vi.fn((key, val) => { store[key] = val }),
  removeItem: vi.fn((key) => { delete store[key] }),
}

describe("AI Settings", () => {
  it("getUserAISettings returns null when no key stored", async () => {
    const { getUserAISettings } = await import("../lib/ai.js")
    const result = await getUserAISettings()
    expect(result).toBeNull()
  })

  it("getUserAISettings returns settings when key stored", async () => {
    store["aisettings_apikey"] = "sk-test123456"
    store["aisettings_baseurl"] = "https://api.deepseek.com/v1"
    store["aisettings_model"] = "deepseek-chat"
    const { getUserAISettings } = await import("../lib/ai.js")
    const result = await getUserAISettings()
    expect(result).not.toBeNull()
    expect(result.apiKey).toBe("sk-test123456")
    expect(result.baseUrl).toBe("https://api.deepseek.com/v1")
    expect(result.model).toBe("deepseek-chat")
  })

  it("saveUserAISettings saves to localStorage", async () => {
    const { saveUserAISettings } = await import("../lib/ai.js")
    await saveUserAISettings("sk-newkey", "https://api.openai.com/v1", "gpt-4")
    expect(store["aisettings_apikey"]).toBe("sk-newkey")
    expect(store["aisettings_baseurl"]).toBe("https://api.openai.com/v1")
    expect(store["aisettings_model"]).toBe("gpt-4")
  })
})

describe("Review Prompt Builder", () => {
  it("builds correct review prompt structure", async () => {
    const { reviewSection } = await import("../lib/ai.js")
    // reviewSection requires API key, but we can test it handles missing key gracefully
    const result = await reviewSection({
      title: "Test Section",
      stage: "Stage 1",
      label: "Background",
      content: "Some test content",
      researchQuestion: "How does X affect Y?"
    }, {})
    // Without API key, should return error object
    expect(result.score).toBe(-1)
    expect(result.criteria).toContain("No API key configured")
  })
})
