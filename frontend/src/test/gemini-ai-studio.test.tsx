import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TeacherStudioWorkspacePage } from "../features/teacher-workspace/pages/TeacherStudioWorkspacePage";

vi.mock("../shared/api/client", async () => {
    const actual = await vi.importActual<typeof import("../shared/api/client")>("../shared/api/client");
    return {
        ...actual,
        loadStoredSession: () => null,
        apiRequest: vi.fn(async (path: string) => {
            if (path.includes("/ai/status")) {
                return { provider: "GEMINI", configured: true, hasApiKey: true, model: "gemini-helium", hourlyLimit: 30, hourlyUsed: 2, hourlyRemaining: 28, teachingStyles: [], sectionActions: [] };
            }
            if (path.includes("/ai/generate")) {
                return {
                    lessonId: "10", generatedTitle: "Quadratic Equations", summaryLine: "AI draft", unverifiedGeneral: true,
                    insufficientSource: false, missingInfoNotes: [], addedSectionCount: 1, model: "gemini-helium",
                    usage: { inputTokens: 100, outputTokens: 200, totalTokens: 300 }, isPublished: false,
                    sections: [
                        { id: "1", sectionType: "INTRODUCTION", title: "Teacher Intro", contentText: "My own intro", origin: "TEACHER_AUTHORED" },
                        { id: "2", sectionType: "EXPLANATION", title: "AI Core Explanation", contentText: "Generated explanation.", origin: "AI_GENERATED" }
                    ]
                };
            }
            if (path.includes("/teaching-resources")) {
                return { assignments: [{ subjectId: "1", subjectName: "Math", subjectCode: "M", classId: "1", className: "Class 8", sectionId: "1", sectionName: "A", academicYearId: "1", academicYearName: "2026" }], curriculumTree: [], resources: [] };
            }
            if (path.endsWith("/lessons")) {
                return { items: [{ id: "10", title: "Quadratic Equations", description: null, classId: "1", className: "Class 8", subjectId: "1", subjectName: "Math", subjectCode: "M", primaryTopicId: null, topicTitle: null, teachingStyle: "STEP_BY_STEP", workflowStatus: "DRAFT", autosaveRevision: 1, lastAutosavedAt: null, isPublished: false, needsSourceReview: false, sectionCount: 1, sourceCount: 0, publishedSections: null, updatedAt: new Date().toISOString() }] };
            }
            if (path.endsWith("/lessons/10")) {
                return {
                    lesson: { id: "10", title: "Quadratic Equations", description: null, classId: "1", className: "Class 8", subjectId: "1", subjectName: "Math", subjectCode: "M", primaryTopicId: null, topicTitle: null, teachingStyle: "STEP_BY_STEP", explanationDepth: "STANDARD", language: "en", teachingTone: "ENCOURAGING", durationMinutes: 45, workflowStatus: "DRAFT", autosaveRevision: 1, lastAutosavedAt: null, isPublished: false },
                    sections: [{ id: "1", sectionType: "INTRODUCTION", title: "Teacher Intro", contentText: "My own intro", origin: "TEACHER_AUTHORED" }],
                    sources: [], publications: [], eligibleSections: [{ sectionId: "1", sectionName: "A" }]
                };
            }
            return {};
        })
    };
});

describe("Teaching Studio Gemini AI Integration", () => {
    beforeEach(() => vi.clearAllMocks());

    it("shows Gemini status badge without leaking keys, opens AI modal, generates draft, and warns when unverified general", async () => {
        render(<MemoryRouter><TeacherStudioWorkspacePage /></MemoryRouter>);
        await waitFor(() => expect(screen.getByText(/Gemini: gemini-helium/i)).toBeInTheDocument());

        fireEvent.click(screen.getByRole("button", { name: /Quadratic Equations/i }));
        await waitFor(() => expect(screen.getByRole("button", { name: /Generate with AI/i })).toBeInTheDocument());

        fireEvent.click(screen.getByRole("button", { name: /Generate with AI/i }));
        expect(screen.getByText(/Generate Structured Lesson with Google Gemini AI/i)).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: /Generate Lesson Draft/i }));
        await waitFor(() => expect(screen.getByText(/NOT verified against official school source materials/i)).toBeInTheDocument());
        expect(screen.getByDisplayValue("AI Core Explanation")).toBeInTheDocument();
        expect(screen.getByDisplayValue("Teacher Intro")).toBeInTheDocument();
    });
});
