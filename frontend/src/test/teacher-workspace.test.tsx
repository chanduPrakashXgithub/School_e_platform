import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MyCoursesPage } from "../features/teacher-workspace/pages/MyCoursesPage";
import { TeachingResourcesExplorerPage } from "../features/teacher-workspace/pages/TeachingResourcesExplorerPage";
import { TeacherStudioWorkspacePage } from "../features/teacher-workspace/pages/TeacherStudioWorkspacePage";

const mockApiRequest = vi.fn();
vi.mock("../shared/api/client", async () => {
    const actual = await vi.importActual<typeof import("../shared/api/client")>("../shared/api/client");
    return { ...actual, apiRequest: (...args: unknown[]) => mockApiRequest(...args) };
});

describe("Teacher Workspace (My Courses, Teaching Resources & Studio)", () => {
    beforeEach(() => { mockApiRequest.mockReset(); });

    it("renders MyCoursesPage with assigned sections and counts", async () => {
        mockApiRequest.mockResolvedValueOnce({
            courses: [{
                courseKey: "1:8:1", academicYearId: "1", academicYearName: "2026-2027",
                classId: "8", className: "Class 8", subjectId: "1", subjectName: "Mathematics", subjectCode: "MATH",
                sections: [{ sectionId: "1", sectionName: "A" }, { sectionId: "2", sectionName: "B" }],
                chapterCount: 5, topicCount: 15, approvedResourceCount: 8, preparedLessonCount: 4, publishedLessonCount: 2, draftLessonCount: 2
            }],
            summary: { totalCourses: 1, totalSections: 2, totalApprovedResources: 8, totalPreparedLessons: 4, totalPublishedLessons: 2, totalDraftLessons: 2, lessonsNeedingReview: 0 }
        });

        render(<MemoryRouter><MyCoursesPage /></MemoryRouter>);
        await waitFor(() => expect(screen.getByText("Class 8 — Mathematics")).toBeInTheDocument());
        expect(screen.getByText("A, B")).toBeInTheDocument();
        expect(screen.getByText("Teaching Resources")).toBeInTheDocument();
    });

    it("renders TeachingResourcesExplorerPage and opens full preview modal", async () => {
        const resPayload = {
            assignments: [{ subjectId: "1", subjectName: "Mathematics", subjectCode: "MATH", sectionId: "1", sectionName: "A", classId: "8", className: "Class 8", academicYearId: "1", academicYearName: "2026-2027" }],
            curriculumTree: [{ id: "10", subjectId: "1", classId: "8", title: "Linear Equations", topics: [{ id: "20", title: "Solving ax + b = c", estimatedMinutes: 40, objectives: [] }] }],
            resources: [{
                id: "99", subjectId: "1", subjectName: "Mathematics", classId: "8", className: "Class 8",
                chapterId: "10", chapterTitle: "Linear Equations", topicId: "20", topicTitle: "Solving ax + b = c",
                sourceMethod: "PDF", title: "Official Algebra PDF", description: "Approved chapter", sourceUrl: null,
                originalFilename: "algebra.pdf", mimeType: "application/pdf", byteSize: 5000, currentVersion: 1,
                processingStatus: "EXTRACTION_COMPLETED", approvalStatus: "PUBLISHED", chunkCount: 2,
                uploadedByName: "Course Admin", publishedAt: "2026-12-23", updatedAt: "2026-12-23", privateNote: null, downloadUrl: null
            }]
        };
        const previewPayload = {
            resource: {
                id: "99", subjectId: "1", subjectName: "Mathematics", classId: "8", className: "Class 8",
                chapterId: "10", chapterTitle: "Linear Equations", topicId: "20", topicTitle: "Solving ax + b = c",
                sourceMethod: "PDF", title: "Official Algebra PDF", description: null, sourceUrl: null,
                originalFilename: "algebra.pdf", mimeType: "application/pdf", byteSize: 5000, currentVersion: 1,
                processingStatus: "EXTRACTION_COMPLETED", approvalStatus: "PUBLISHED", metadata: {}, chunkCount: 1,
                uploadedByName: "Course Admin", publishedAt: "2026-12-23", updatedAt: "2026-12-23", privateNote: "", downloadUrl: null
            },
            versions: [],
            chunks: [{ id: "1", chunkIndex: 0, sourceLocator: "Page 1", heading: "Intro", contentText: "Linear equations have degree 1.", structuredJson: null, tokenEstimate: 10 }]
        };
        mockApiRequest.mockImplementation(async (url: string) => {
            if (url.includes("/preview")) return previewPayload;
            return resPayload;
        });

        render(<MemoryRouter><TeachingResourcesExplorerPage /></MemoryRouter>);
        await waitFor(() => expect(screen.getByText("Official Algebra PDF")).toBeInTheDocument());
        fireEvent.click(screen.getByRole("button", { name: /^preview$/i }));
        await waitFor(() => expect(screen.getByText("Linear equations have degree 1.")).toBeInTheDocument());
        expect(screen.getByText(/Page 1/)).toBeInTheDocument();
    });

    it("renders TeacherStudioWorkspacePage with lessons list and section publish panel", async () => {
        mockApiRequest.mockImplementation(async (url: string) => {
            if (url.endsWith("/teaching-resources")) {
                return {
                    assignments: [{ subjectId: "1", subjectName: "Mathematics", subjectCode: "MATH", sectionId: "1", sectionName: "A", classId: "8", className: "Class 8", academicYearId: "1", academicYearName: "2026-2027" }],
                    curriculumTree: [],
                    resources: []
                };
            }
            if (url.endsWith("/lessons/50")) {
                return {
                    lesson: {
                        id: "50", title: "T1 Linear Walkthrough", description: null, classId: "8", className: "Class 8",
                        subjectId: "1", subjectName: "Mathematics", subjectCode: "MATH", primaryTopicId: "20", topicTitle: "Solving ax + b = c",
                        teachingStyle: "STEP_BY_STEP", explanationDepth: "STANDARD", language: "en", teachingTone: "ENCOURAGING",
                        durationMinutes: 45, workflowStatus: "DRAFT", autosaveRevision: 1, lastAutosavedAt: null, isPublished: false
                    },
                    sections: [{ id: "1", sectionType: "EXPLANATION", title: "Core Concept", contentText: "Isolate x.", origin: "TEACHER_AUTHORED" }],
                    sources: [{ id: "1", resourceId: "99", resourceTitle: "Official Algebra PDF", sourceMethod: "PDF", currentVersion: 1, sourceLocator: "Page 1", needsReview: false }],
                    publications: [],
                    eligibleSections: [{ sectionId: "1", sectionName: "A" }]
                };
            }
            return {
                items: [{
                    id: "50", title: "T1 Linear Walkthrough", description: null, classId: "8", className: "Class 8",
                    subjectId: "1", subjectName: "Mathematics", subjectCode: "MATH", primaryTopicId: "20", topicTitle: "Solving ax + b = c",
                    teachingStyle: "STEP_BY_STEP", workflowStatus: "DRAFT", autosaveRevision: 1, lastAutosavedAt: null,
                    isPublished: false, needsSourceReview: false, sectionCount: 2, sourceCount: 1, publishedSections: null, updatedAt: "2026-12-23"
                }]
            };
        });

        render(<MemoryRouter><TeacherStudioWorkspacePage /></MemoryRouter>);
        await waitFor(() => expect(screen.getByText("T1 Linear Walkthrough")).toBeInTheDocument());
        fireEvent.click(screen.getByText("T1 Linear Walkthrough"));
        await waitFor(() => expect(screen.getByText("Publish to Selected Sections")).toBeInTheDocument());
        expect(screen.getByText("Section A")).toBeInTheDocument();
    });
});
