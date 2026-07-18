import { apiRequest, createQueryString } from "./client";

export async function listCourseJournal(filters = {}) {
  return apiRequest(`/course-journal${createQueryString(filters)}`);
}

export async function courseJournalDetail(slug) {
  return apiRequest(`/course-journal/${encodeURIComponent(slug)}`);
}

export async function adminListCourseJournal(filters = {}) {
  return apiRequest(`/admin/course-journal${createQueryString(filters)}`, {
    auth: true,
  });
}

export async function adminCourseJournalDetail(id) {
  return apiRequest(`/admin/course-journal/${id}`, {
    auth: true,
  });
}

export async function adminCreateCourseJournal(payload) {
  return apiRequest("/admin/course-journal", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateCourseJournal(id, payload) {
  return apiRequest(`/admin/course-journal/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteCourseJournal(id) {
  return apiRequest(`/admin/course-journal/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function adminPublishCourseJournal(id) {
  return adminUpdateCourseJournal(id, {
    is_published: true,
  });
}

export async function adminUnpublishCourseJournal(id) {
  return adminUpdateCourseJournal(id, {
    is_published: false,
  });
}

export async function adminPreviewCourseJournal(markdownContent) {
  return apiRequest("/admin/course-journal/preview", {
    method: "POST",
    auth: true,
    body: JSON.stringify({
      markdown_content: markdownContent,
    }),
  });
}

export async function adminImportCourseJournal(file) {
  const formData = new FormData();

  formData.append("file", file);

  return apiRequest("/admin/course-journal/import", {
    method: "POST",
    auth: true,
    body: formData,
  });
}

/*
Requires apiRequest() to support responseType: "blob".

Expected result:
{
  blob: Blob,
  filename: "2026-07-10--lesson-slug.md"
}
*/
export async function adminExportCourseJournal(id) {
  return apiRequest(`/admin/course-journal/${id}/export`, {
    auth: true,
    responseType: "blob",
  });
}
