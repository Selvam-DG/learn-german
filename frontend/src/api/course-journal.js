import {
  apiRequest,
  createQueryString,
} from "./client";

/*
Public response:
{
  items: [],
  pagination: {
    page,
    per_page,
    total_items,
    total_pages,
    has_next,
    has_previous
  }
}
*/
export async function listCourseJournal(filters = {}) {
  return apiRequest(
    `/course-journal${createQueryString(filters)}`,
  );
}

export async function courseJournalDetail(slug) {
  return apiRequest(
    `/course-journal/${encodeURIComponent(slug)}`,
  );
}

/*
Admin response:
{
  items: [],
  counts: {
    total,
    published,
    private
  },
  pagination: {}
}
*/
export async function adminListCourseJournal(
  filters = {},
) {
  return apiRequest(
    `/admin/course-journal${createQueryString(filters)}`,
    { auth: true },
  );
}

export async function adminCourseJournalDetail(id) {
  return apiRequest(`/admin/course-journal/${id}`, {
    auth: true,
  });
}

export async function adminCreateCourseJournal(
  payload,
) {
  return apiRequest("/admin/course-journal", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateCourseJournal(
  id,
  payload,
) {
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


