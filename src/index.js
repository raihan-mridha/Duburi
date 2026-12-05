/**
 * Duburi (duburi.org) — Cloudflare Worker Router Entry Point
 * Bindings (wrangler.jsonc):
 *   - env.DB           (Cloudflare D1)  -> Writings, Books, Courses, Comments, Users, Messages, Notifications
 *   - env.MEDIA_BUCKET (Cloudflare R2)  -> AVIF/WebP image & MP3/M4A audio storage + Range streaming
 *   - env.AI           (Workers AI)     -> Article Text-to-Speech (TTS) & editorial helpers
 *   - env.ASSETS       (Static Assets)  -> Static HTML/CSS/JS/SVG/AVIF/WebP files
 */

import { corsHeaders, errorResponse, jsonResponse } from './lib/helpers.js';

import {
  handleAdminResetUserPassword,
  handleCreateOrSyncSession,
  handleDeleteRole,
  handleDeleteSession,
  handleGetSession,
  handleListRoles,
  handleSyncUserRole,
  handleUpsertRole,
  handleVerifyPasswordLogin
} from './routes/auth.js';

import {
  handleAddCategory,
  handleCreateQuizSubmission,
  handleDeleteCategory,
  handleDeleteQuizSubmission,
  handleDeleteWriting,
  handleGetFollowedSeries,
  handleGetWriting,
  handleListCategories,
  handleListQuizSubmissions,
  handleListWritings,
  handleReactWriting,
  handleToggleFollowSeries,
  handleUpdateQuizSubmission,
  handleUpsertWriting
} from './routes/writings.js';

import {
  handleCreateComment,
  handleDeleteComment,
  handleListComments
} from './routes/comments.js';

import {
  handleDeleteBook,
  handleGetBook,
  handleListBooks,
  handleUpsertBook
} from './routes/books.js';

import {
  handleDeleteCourse,
  handleGetCourse,
  handleGetHomeFeaturedCoursesSettings,
  handleListCourses,
  handlePremiumCatalog,
  handlePublicStats,
  handleSaveHomeFeaturedCoursesSettings,
  handleUpsertCourse
} from './routes/courses.js';

import {
  handleApprovePayment,
  handleCreateMessage,
  handleDeclinePayment,
  handleGetMessages,
  handleGetMyAccess,
  handleGetPaymentSettings,
  handleListMessageThreads,
  handleListNotifications,
  handleMarkNotificationsRead,
  handleSavePaymentSettings,
  handleSubmitPaymentForm,
  handleUnreadSummary
} from './routes/messages.js';

import {
  handleAudioList,
  handleAudioStream,
  handleMediaCleanupOrphans,
  handleMediaDelete,
  handleMediaDeleteBatch,
  handleMediaServe,
  handleMediaUpload
} from './routes/media.js';

import {
  handleAiExcerpt,
  handleAiTts
} from './routes/ai.js';

import {
  handleCancelStudentTuition,
  handleGetStudentTuition,
  handleGetTuitionProgram,
  handleGetTutor,
  handleGetTutorMe,
  handleListTuitionPrograms,
  handleListTutors,
  handleRequestStudentTuition,
  handleTutorQuickUpdate
} from './routes/tutors.js';

import {
  handleAdminApproveTuitionSubscription,
  handleAdminAssignCourseTutors,
  handleAdminCancelTuitionSubscription,
  handleAdminDeleteTuitionProgram,
  handleAdminDeleteTutor,
  handleAdminListTuitionPrograms,
  handleAdminListTuitionSubscriptions,
  handleAdminListTutors,
  handleAdminToggleTutorRole,
  handleAdminUpsertTuitionProgram,
  handleAdminUpsertTutor
} from './routes/admin.js';

const BLOCKED_STATIC_PATHS = [
  '/src/',
  '/.git/',
  '/.git',
  '/.github/',
  '/.wrangler/',
  '/.wrangler',
  '/.assetsignore',
  '/.gitignore',
  '/.dev.vars',
  '/wrangler.jsonc',
  '/wrangler.toml',
  '/readme-deploy.txt'
];

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const lowerPath = pathname.toLowerCase();

    // Never expose Worker source, git/wrangler state, SQL schemas, or non-public docs
    if (lowerPath.endsWith('.sql') || BLOCKED_STATIC_PATHS.some((p) => lowerPath === p || lowerPath.startsWith(p))) {
      return new Response('Not Found', { status: 404 });
    }

    // Handle CORS preflight cleanly for API routes
    if (request.method === 'OPTIONS' && pathname.startsWith('/api/')) {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    try {
      // --- DYNAMIC SESSION & ROLE PERMISSIONS API ---
      if (pathname === '/api/auth/login' && request.method === 'POST') {
        return await handleVerifyPasswordLogin(request, env);
      }
      if (pathname === '/api/auth/session') {
        if (request.method === 'POST') return await handleCreateOrSyncSession(request, env);
        if (request.method === 'GET') return await handleGetSession(request, env);
        if (request.method === 'DELETE') return await handleDeleteSession(request, env);
      }
      const adminResetPwMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/password$/);
      if (adminResetPwMatch && request.method === 'POST') {
        return await handleAdminResetUserPassword(request, env, adminResetPwMatch[1]);
      }
      if (pathname === '/api/roles') {
        if (request.method === 'GET') return await handleListRoles(request, env);
        if (request.method === 'POST') return await handleUpsertRole(request, env, null);
      }
      const roleMatch = pathname.match(/^\/api\/roles\/([^/]+)$/);
      if (roleMatch) {
        const rSlug = decodeURIComponent(roleMatch[1]);
        if (request.method === 'PUT' || request.method === 'PATCH') return await handleUpsertRole(request, env, rSlug);
        if (request.method === 'DELETE') return await handleDeleteRole(request, env, rSlug);
      }
      const userRoleMatch = pathname.match(/^\/api\/users\/([^/]+)\/role$/);
      if (userRoleMatch && (request.method === 'PATCH' || request.method === 'PUT')) {
        return await handleSyncUserRole(request, env, userRoleMatch[1]);
      }

      // --- PERSONAL TUTORS, TUITION PROGRAMS & STUDENT SUBSCRIPTIONS API (v131) ---
      if (pathname === '/api/tutors' && request.method === 'GET') {
        return await handleListTutors(request, env);
      }
      const tutorMatch = pathname.match(/^\/api\/tutors\/([^/]+)$/);
      if (tutorMatch && request.method === 'GET') {
        return await handleGetTutor(request, env, decodeURIComponent(tutorMatch[1]));
      }
      if (pathname === '/api/tuition-programs' && request.method === 'GET') {
        return await handleListTuitionPrograms(request, env);
      }
      const tpMatch = pathname.match(/^\/api\/tuition-programs\/([^/]+)$/);
      if (tpMatch && request.method === 'GET') {
        return await handleGetTuitionProgram(request, env, decodeURIComponent(tpMatch[1]));
      }
      if (pathname === '/api/tutor/me' && request.method === 'GET') {
        return await handleGetTutorMe(request, env, url);
      }
      if (pathname === '/api/tutor/quick-update' && (request.method === 'POST' || request.method === 'PATCH' || request.method === 'PUT')) {
        return await handleTutorQuickUpdate(request, env);
      }
      if (pathname === '/api/student/tuition' && request.method === 'GET') {
        return await handleGetStudentTuition(request, env);
      }
      if (pathname === '/api/student/tuition/request' && request.method === 'POST') {
        return await handleRequestStudentTuition(request, env);
      }
      const studentCancelMatch = pathname.match(/^\/api\/student\/tuition\/([^/]+)\/cancel$/);
      if (studentCancelMatch && request.method === 'POST') {
        return await handleCancelStudentTuition(request, env, decodeURIComponent(studentCancelMatch[1]));
      }
      if (pathname === '/api/admin/tutors/toggle-role' && request.method === 'POST') {
        return await handleAdminToggleTutorRole(request, env);
      }
      if (pathname === '/api/admin/tutors') {
        if (request.method === 'GET') return await handleAdminListTutors(request, env);
        if (request.method === 'POST') return await handleAdminUpsertTutor(request, env, null);
      }
      const adminTutorMatch = pathname.match(/^\/api\/admin\/tutors\/([^/]+)$/);
      if (adminTutorMatch) {
        const tId = decodeURIComponent(adminTutorMatch[1]);
        if (request.method === 'PUT' || request.method === 'PATCH') return await handleAdminUpsertTutor(request, env, tId);
        if (request.method === 'DELETE') return await handleAdminDeleteTutor(request, env, tId);
      }
      if (pathname === '/api/admin/tuition-programs') {
        if (request.method === 'GET') return await handleAdminListTuitionPrograms(request, env);
        if (request.method === 'POST') return await handleAdminUpsertTuitionProgram(request, env, null);
      }
      const adminTpMatch = pathname.match(/^\/api\/admin\/tuition-programs\/([^/]+)$/);
      if (adminTpMatch) {
        const tpId = decodeURIComponent(adminTpMatch[1]);
        if (request.method === 'PUT' || request.method === 'PATCH') return await handleAdminUpsertTuitionProgram(request, env, tpId);
        if (request.method === 'DELETE') return await handleAdminDeleteTuitionProgram(request, env, tpId);
      }
      const adminCourseTutorsMatch = pathname.match(/^\/api\/admin\/courses\/([^/]+)\/assign-tutors$/);
      if (adminCourseTutorsMatch && request.method === 'POST') {
        return await handleAdminAssignCourseTutors(request, env, decodeURIComponent(adminCourseTutorsMatch[1]));
      }
      if (pathname === '/api/admin/tuition-subscriptions' && request.method === 'GET') {
        return await handleAdminListTuitionSubscriptions(request, env);
      }
      const adminSubApproveMatch = pathname.match(/^\/api\/admin\/tuition-subscriptions\/([^/]+)\/approve$/);
      if (adminSubApproveMatch && request.method === 'POST') {
        return await handleAdminApproveTuitionSubscription(request, env, decodeURIComponent(adminSubApproveMatch[1]));
      }
      const adminSubCancelMatch = pathname.match(/^\/api\/admin\/tuition-subscriptions\/([^/]+)\/cancel$/);
      if (adminSubCancelMatch && request.method === 'POST') {
        return await handleAdminCancelTuitionSubscription(request, env, decodeURIComponent(adminSubCancelMatch[1]));
      }

      // --- COURSES CRUD & PREMIUM CATALOG API ---
      if (pathname === '/api/courses') {
        if (request.method === 'GET') return await handleListCourses(request, env, url);
        if (request.method === 'POST') return await handleUpsertCourse(request, env, null);
      }
      const courseMatch = pathname.match(/^\/api\/courses\/([^/]+)$/);
      if (courseMatch) {
        const cKey = decodeURIComponent(courseMatch[1]);
        if (request.method === 'GET') return await handleGetCourse(request, env, cKey);
        if (request.method === 'PUT' || request.method === 'PATCH') return await handleUpsertCourse(request, env, cKey);
        if (request.method === 'DELETE') return await handleDeleteCourse(request, env, cKey);
      }
      if (pathname === '/api/catalog/premium' && request.method === 'GET') {
        return await handlePremiumCatalog(request, env);
      }

      // --- PAYMENT SETTINGS, UNLOCKED ACCESS, UNREAD SUMMARY & NOTIFICATIONS ---
      if (pathname === '/api/settings/payment') {
        if (request.method === 'GET') return await handleGetPaymentSettings(request, env);
        if (request.method === 'PUT' || request.method === 'POST') return await handleSavePaymentSettings(request, env);
      }
      if (pathname === '/api/settings/home-featured-courses') {
        if (request.method === 'GET') return await handleGetHomeFeaturedCoursesSettings(request, env);
        if (request.method === 'PUT' || request.method === 'POST') return await handleSaveHomeFeaturedCoursesSettings(request, env);
      }
      if (pathname === '/api/my-access' && request.method === 'GET') {
        return await handleGetMyAccess(request, env);
      }
      if (pathname === '/api/unread-summary' && request.method === 'GET') {
        return await handleUnreadSummary(request, env);
      }
      if (pathname === '/api/notifications' && request.method === 'GET') {
        return await handleListNotifications(request, env, url);
      }
      if (pathname === '/api/notifications/read' && request.method === 'POST') {
        return await handleMarkNotificationsRead(request, env);
      }
      if (pathname === '/api/series/following' && request.method === 'GET') {
        return await handleGetFollowedSeries(request, env);
      }
      if (pathname === '/api/series/follow' && request.method === 'POST') {
        return await handleToggleFollowSeries(request, env);
      }

      // --- TEXT-ONLY MESSAGES INBOX & PAYMENT WORKFLOW ---
      if (pathname === '/api/messages/threads' && request.method === 'GET') {
        return await handleListMessageThreads(request, env);
      }
      if (pathname === '/api/messages') {
        if (request.method === 'GET') return await handleGetMessages(request, env, url);
        if (request.method === 'POST') return await handleCreateMessage(request, env);
      }
      const msgSubmitMatch = pathname.match(/^\/api\/messages\/([^/]+)\/submit-payment$/);
      if (msgSubmitMatch && request.method === 'POST') {
        return await handleSubmitPaymentForm(request, env, decodeURIComponent(msgSubmitMatch[1]));
      }
      const msgApproveMatch = pathname.match(/^\/api\/messages\/([^/]+)\/approve$/);
      if (msgApproveMatch && request.method === 'POST') {
        return await handleApprovePayment(request, env, decodeURIComponent(msgApproveMatch[1]));
      }
      const msgDeclineMatch = pathname.match(/^\/api\/messages\/([^/]+)\/decline$/);
      if (msgDeclineMatch && request.method === 'POST') {
        return await handleDeclinePayment(request, env, decodeURIComponent(msgDeclineMatch[1]));
      }

      // --- PUBLIC D1 COUNTS FOR HOMEPAGE CARD ---
      if (pathname === '/api/stats' && request.method === 'GET') {
        return await handlePublicStats(request, env);
      }

      // --- HEALTH CHECK ---
      if (pathname === '/api/health' && request.method === 'GET') {
        return jsonResponse(
          {
            ok: true,
            service: 'duburi-worker',
            bindings: {
              db: Boolean(env.DB),
              r2: Boolean(env.MEDIA_BUCKET),
              ai: Boolean(env.AI),
              assets: Boolean(env.ASSETS),
              adminTokenConfigured: Boolean(env.ADMIN_API_TOKEN)
            }
          },
          200,
          request
        );
      }

      // --- PUBLIC PODCAST & AUDIO STREAMING VIA /api/audio/* (R2 MEDIA_BUCKET) ---
      if ((pathname === '/api/audio' || pathname === '/api/audio/') && request.method === 'GET') {
        return await handleAudioList(request, env, url);
      }
      if (pathname.startsWith('/api/audio/') && (request.method === 'GET' || request.method === 'HEAD')) {
        return await handleAudioStream(request, env, pathname.slice('/api/audio/'.length));
      }

      // --- R2 MEDIA STREAMING ---
      if (pathname.startsWith('/media/') && (request.method === 'GET' || request.method === 'HEAD')) {
        return await handleMediaServe(request, env, pathname.slice('/media/'.length));
      }

      // --- R2 MEDIA UPLOAD / DELETE / ORPHAN CLEANUP ---
      if (pathname === '/api/media/upload' && request.method === 'POST') {
        return await handleMediaUpload(request, env);
      }
      if (pathname === '/api/media/delete' && request.method === 'POST') {
        return await handleMediaDeleteBatch(request, env);
      }
      if (pathname === '/api/media/cleanup' && request.method === 'POST') {
        return await handleMediaCleanupOrphans(request, env);
      }
      if (pathname.startsWith('/api/media/') && request.method === 'DELETE') {
        return await handleMediaDelete(request, env, pathname.slice('/api/media/'.length));
      }

      // --- D1 WRITINGS API ---
      if (pathname === '/api/writings' && request.method === 'GET') {
        return await handleListWritings(request, env, url);
      }
      if (pathname === '/api/writings' && request.method === 'POST') {
        return await handleUpsertWriting(request, env, null);
      }

      const reactMatch = pathname.match(/^\/api\/writings\/([^/]+)\/react$/);
      if (reactMatch && request.method === 'POST') {
        return await handleReactWriting(request, env, decodeURIComponent(reactMatch[1]));
      }

      const writingMatch = pathname.match(/^\/api\/writings\/([^/]+)$/);
      if (writingMatch) {
        const key = decodeURIComponent(writingMatch[1]);
        if (request.method === 'GET') return await handleGetWriting(request, env, key);
        if (request.method === 'PATCH' || request.method === 'PUT') {
          return await handleUpsertWriting(request, env, key);
        }
        if (request.method === 'DELETE') return await handleDeleteWriting(request, env, key);
      }

      // --- D1 COMMENTS API ---
      if (pathname === '/api/comments' && request.method === 'GET') {
        return await handleListComments(request, env, url);
      }
      if (pathname === '/api/comments' && request.method === 'POST') {
        return await handleCreateComment(request, env);
      }
      const commentMatch = pathname.match(/^\/api\/comments\/([^/]+)$/);
      if (commentMatch && request.method === 'DELETE') {
        return await handleDeleteComment(request, env, decodeURIComponent(commentMatch[1]));
      }

      // --- D1 BOOKS & MANUAL PAGES API ---
      if (pathname === '/api/books' && request.method === 'GET') {
        return await handleListBooks(request, env, url);
      }
      if (pathname === '/api/books' && request.method === 'POST') {
        return await handleUpsertBook(request, env, null);
      }
      const bookMatch = pathname.match(/^\/api\/books\/([^/]+)$/);
      if (bookMatch) {
        const key = decodeURIComponent(bookMatch[1]);
        if (request.method === 'GET') return await handleGetBook(request, env, key);
        if (request.method === 'PUT' || request.method === 'PATCH') {
          return await handleUpsertBook(request, env, key);
        }
        if (request.method === 'DELETE') return await handleDeleteBook(request, env, key);
      }

      // Clean reader route: /books/:slug -> serves full-screen book.html
      if (pathname.match(/^\/books\/[^/]+\/?$/) && (request.method === 'GET' || request.method === 'HEAD') && env.ASSETS) {
        const bookAssetUrl = new URL('/book.html', url.origin);
        return await env.ASSETS.fetch(new Request(bookAssetUrl.toString(), request));
      }

      // --- D1 CUSTOM CATEGORIES API (WRITINGS & BOOKS) ---
      if (pathname === '/api/categories' && request.method === 'GET') {
        return await handleListCategories(request, env);
      }
      if (pathname === '/api/categories' && request.method === 'POST') {
        return await handleAddCategory(request, env);
      }
      if (pathname === '/api/categories' && request.method === 'DELETE') {
        return await handleDeleteCategory(request, env, url);
      }

      // --- D1 OPEN-ENDED QUIZ SUBMISSIONS API ---
      if (pathname === '/api/quiz-submissions' && request.method === 'GET') {
        return await handleListQuizSubmissions(request, env);
      }
      if (pathname === '/api/quiz-submissions' && request.method === 'POST') {
        return await handleCreateQuizSubmission(request, env);
      }
      const qSubMatch = pathname.match(/^\/api\/quiz-submissions\/([^/]+)$/);
      if (qSubMatch) {
        const sid = decodeURIComponent(qSubMatch[1]);
        if (request.method === 'PATCH') return await handleUpdateQuizSubmission(request, env, sid);
        if (request.method === 'DELETE') return await handleDeleteQuizSubmission(request, env, sid);
      }

      // --- WORKERS AI API ---
      if (pathname === '/api/ai/tts' && request.method === 'POST') {
        return await handleAiTts(request, env);
      }
      if (pathname === '/api/ai/excerpt' && request.method === 'POST') {
        return await handleAiExcerpt(request, env);
      }

      // Unknown /api/* route -> clean JSON 404
      if (pathname.startsWith('/api/')) {
        return errorResponse('API endpoint not found.', 404, request);
      }

      // --- SERVE STATIC WEBSITE ASSETS ---
      if (env.ASSETS) {
        return await env.ASSETS.fetch(request);
      }
      return new Response('Static assets binding (ASSETS) not configured.', { status: 500 });
    } catch (err) {
      return errorResponse(err && err.message ? err.message : 'Internal server error.', 500, request);
    }
  }
};
