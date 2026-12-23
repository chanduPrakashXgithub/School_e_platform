import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AcademicManagementPage } from "../features/course-admin/pages/AcademicManagementPage";
import { ContentLibraryPage } from "../features/course-admin/pages/ContentLibraryPage";
import { AiLessonStudioPage } from "../features/studio/AiLessonStudioPage";

const mockApiRequest = vi.fn();
vi.mock("../shared/api/client", async () => {
    const actual = await vi.importActual<typeof import("../shared/api/client")>("../shared/api/client");
    return { ...actual, apiRequest: (...args: unknown[]) => mockApiRequest(...args) };
});

describe("Curriculum Platform & AI Lesson Studio UI", () => {
    beforeEach(() => { mockApiRequest.mockReset(); });

    it("renders AcademicManagementPage with academic years, classes, and mappings", async () => {
        mockApiRequest
            .mockResolvedValueOnce({ items: [{ id: "1", name: "2026-2027", startDate: "2026-06-01", endDate: "2027-05-31", isCurrent: true }] })
            .mockResolvedValueOnce({ items: [{ id: "1", name: "Class 8", displayOrder: 8, sections: [{ id: "10", classId: "1", academicYearId: "1", academicYearName: "2026-2027", name: "A", activeStudents: 25 }] }] })
            .mockResolvedValueOnce({ items: [] })
            .mockResolvedValueOnce({ items: [{ id: "1", name: "Mathematics", code: "MATH" }] });

        render(<MemoryRouter><AcademicManagementPage /></MemoryRouter>);
        await waitFor(() => expect(screen.getAllByText("2026-2027").length).toBeGreaterThanOrEqual(1));
        expect(screen.getByText(/A \(25 students\)/)).toBeInTheDocument();
    });

    it("renders ContentLibraryPage with uploaded resources and actions", async () => {
        mockApiRequest
            .mockResolvedValueOnce({
                items: [{
                    id: "1", publicId: "u1", academicYearId: "1", classId: "1", className: "Class 8",
                    subjectId: "1", subjectName: "Mathematics", chapterId: null, chapterTitle: null, topicId: null, topicTitle: "Linear Equations",
                    sourceMethod: "PDF", title: "Algebra Textbook Ch 1", description: null, sourceUrl: null, originalFilename: "ch1.pdf",
                    mimeType: "application/pdf", byteSize: 1024, currentVersion: 1, processingStatus: "EXTRACTION_COMPLETED",
                    approvalStatus: "REVIEW_REQUIRED", metadata: {}, errorMessage: null, chunkCount: 4,
                    createdByName: "Course Admin", createdAt: "2026-12-23", updatedAt: "2026-12-23", downloadUrl: null
                }],
                pagination: { page: 1, limit: 50, total: 1, totalPages: 1 }
            })
            .mockResolvedValueOnce({ items: [{ id: "1", name: "Mathematics", code: "MATH" }] });

        render(<MemoryRouter><ContentLibraryPage /></MemoryRouter>);
        await waitFor(() => expect(screen.getByText("Algebra Textbook Ch 1")).toBeInTheDocument());
        expect(screen.getByText("Approve")).toBeInTheDocument();
        expect(screen.getByText("Publish")).toBeInTheDocument();
    });

    it("renders AiLessonStudioPage showing honest provider capabilities and approved sources", async () => {
        mockApiRequest
            .mockResolvedValueOnce({
                assignments: [{ subjectId: "1", subjectName: "Mathematics", subjectCode: "MATH", sectionId: "1", sectionName: "A", classId: "1", className: "Class 8", academicYearName: "2026-2027" }],
                topics: [{ id: "5", title: "One-Variable Equations", chapterTitle: "Linear Equations", subjectId: "1", classId: "1", estimatedMinutes: 40 }],
                approvedResources: [{ id: "9", subjectId: "1", topicId: "5", title: "Approved Algebra Guide", sourceMethod: "MANUAL", currentVersion: 1, chunkCount: 3, approvalStatus: "PUBLISHED", downloadUrl: null }],
                sourceUpdateAlerts: []
            })
            .mockResolvedValueOnce({
                ai: { providerName: "SOURCE_GROUNDED_LOCAL", externalLlmConfigured: false, mode: "SOURCE_GROUNDED_SYNTHESIS" },
                video: { ffmpegAvailable: true, ttsProviderConfigured: false, imageAiConfigured: false, supportedVideoExport: "MP4_H264_STORYBOARD" },
                teachingStyles: ["STEP_BY_STEP", "STORY_BASED"],
                generationModes: ["COMPLETE_LESSON", "PRESENTATION"]
            })
            .mockResolvedValueOnce({ items: [] });

        render(<MemoryRouter><AiLessonStudioPage /></MemoryRouter>);
        await waitFor(() => expect(screen.getByText("Approved Algebra Guide")).toBeInTheDocument());
        expect(screen.getByText("SOURCE_GROUNDED_LOCAL")).toBeInTheDocument();
        expect(screen.getByText("ffmpeg MP4 ready")).toBeInTheDocument();
    });
});
