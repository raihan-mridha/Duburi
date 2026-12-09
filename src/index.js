/**
 * Duburi (duburi.org) — Cloudflare Worker Router Entry Point
 * Bindings (wrangler.jsonc):
 *   - env.DB           (Cloudflare D1)  -> Writings, Books, Courses, Comments, Users, Messages, Notifications
 *   - env.MEDIA_BUCKET (Cloudflare R2)  -> AVIF/WebP image & MP3/M4A audio storage + Range streaming
 *   - env.AI           (Workers AI)     -> Article Text-to-Speech (TTS) & editorial helpers
 *   - env.ASSETS       (Static Assets)  -> Static HTML/CSS/JS/SVG/AVIF/WebP files
 */

import { corsHeaders, errorResponse, jsonResponse, withCrossSubdomainSessionCookie } from './lib/helpers.js';

import {
  handleAdminResetUserPassword,
  handleCreateOrSyncSession,
  handleDeleteRole,
  handleDeleteSession,
  handleDeleteUser,
  handleGetSession,
  handleListRoles,
  handleListUsers,
  handleRegisterUser,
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
  handleRecordBookRead,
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
  handleGetPushPublicKey,
  handleSubscribePush,
  handleTestPush,
  handleUnsubscribePush
} from './routes/push.js';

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
  handleAddVideoCategory,
  handleCreateVideoComment,
  handleDeleteVideo,
  handleDeleteVideoCategory,
  handleDeleteVideoComment,
  handleGetHomeFeaturedVideosSettings,
  handleGetVideo,
  handleListAllVideoComments,
  handleListVideoCategories,
  handleListVideoComments,
  handleListVideos,
  handleReactVideo,
  handleRecordVideoView,
  handleSaveHomeFeaturedVideosSettings,
  handleToggleVideoCommentLove,
  handleUpsertVideo
} from './routes/videos.js';

import {
  handleAdminGrantTuitionMonths,
  handleAdminRevokeTuitionAccess,
  handleGetTutorProfile,
  handleListTutorAssigned,
  handleListTutors,
  handleListTuitionSubscribers,
  handleSaveTutorProfile
} from './routes/tuition.js';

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
    const host = url.hostname.toLowerCase();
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

    // Dedicated Subdomain Routing for studio.duburi.org (non-API, non-media routes)
    if (
      host === 'studio.duburi.org' &&
      !pathname.startsWith('/api/') &&
      !pathname.startsWith('/media/')
    ) {
      const isStaticStudioAsset =
        lowerPath.startsWith('/assets/') ||
        lowerPath.startsWith('/favicon') ||
        lowerPath === '/sw.js' ||
        lowerPath === '/manifest.webmanifest' ||
        lowerPath === '/robots.txt' ||
        lowerPath === '/sitemap.xml' ||
        lowerPath === '/manifest.json' ||
        lowerPath === '/site.webmanifest';

      if (isStaticStudioAsset) {
        if (env.ASSETS) return await env.ASSETS.fetch(request);
        return new Response('Static assets binding (ASSETS) not configured.', { status: 500 });
      }

      const isStudioRoute =
        lowerPath === '/' ||
        lowerPath === '/studio' ||
        lowerPath === '/studio/' ||
        lowerPath === '/studio.html' ||
        lowerPath === '/watch' ||
        lowerPath === '/watch/' ||
        lowerPath === '/watch.html' ||
        lowerPath === '/studio/watch' ||
        lowerPath === '/studio/watch/' ||
        lowerPath.startsWith('/video/');

      if (isStudioRoute) {
        if (env.ASSETS) {
          const studioAssetUrl = new URL('/studio.html', url.origin);
          let studioResp = await env.ASSETS.fetch(new Request(studioAssetUrl.toString(), request));
          if (studioResp.status >= 300 && studioResp.status < 400) {
            const loc = studioResp.headers.get('Location');
            if (loc) {
              studioResp = await env.ASSETS.fetch(new Request(new URL(loc, url.origin).toString(), request));
            }
          }
          return studioResp;
        }
        return new Response('Static assets binding (ASSETS) not configured.', { status: 500 });
      }

      // Any non-Studio page on studio.duburi.org redirects cleanly to the active main site (SITE_URL)
      const mainSiteOrigin = String(env.SITE_URL || 'https://beta.duburi.org').replace(/\/+$/, '');
      return Response.redirect(mainSiteOrigin + pathname + url.search, 302);
    }

    try {
      // --- DYNAMIC SESSION & ROLE PERMISSIONS API (Cross-Subdomain Domain=.duburi.org) ---
      if (pathname === '/api/auth/register' && request.method === 'POST') {
        const resp = await handleRegisterUser(request, env);
        return await withCrossSubdomainSessionCookie(request, resp);
      }
      if (pathname === '/api/auth/login' && request.method === 'POST') {
        const resp = await handleVerifyPasswordLogin(request, env);
        return await withCrossSubdomainSessionCookie(request, resp);
      }
      if (pathname === '/api/auth/session') {
        if (request.method === 'POST') {
          const resp = await handleCreateOrSyncSession(request, env);
          return await withCrossSubdomainSessionCookie(request, resp);
        }
        if (request.method === 'GET') {
          const resp = await handleGetSession(request, env);
          return await withCrossSubdomainSessionCookie(request, resp, { upgradeOnValid: true });
        }
        if (request.method === 'DELETE') {
          const resp = await handleDeleteSession(request, env);
          return await withCrossSubdomainSessionCookie(request, resp, { isLogout: true });
        }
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
      if (pathname === '/api/users' && request.method === 'GET') {
        return await handleListUsers(request, env);
      }
      const userRoleMatch = pathname.match(/^\/api\/users\/([^/]+)\/role$/);
      if (userRoleMatch && (request.method === 'PATCH' || request.method === 'PUT')) {
        return await handleSyncUserRole(request, env, userRoleMatch[1]);
      }
      const userDeleteMatch = pathname.match(/^\/api\/users\/([^/]+)$/);
      if (userDeleteMatch && request.method === 'DELETE') {
        return await handleDeleteUser(request, env, userDeleteMatch[1]);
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

      // --- TUITION SUBSCRIPTIONS & TUTOR PROFILE API ---
      if (pathname === '/api/tutors' && request.method === 'GET') {
        return await handleListTutors(request, env);
      }
      if (pathname === '/api/tutor/profile') {
        if (request.method === 'GET') return await handleGetTutorProfile(request, env);
        if (request.method === 'PUT' || request.method === 'POST') return await handleSaveTutorProfile(request, env);
      }
      if (pathname === '/api/tutor/assigned' && request.method === 'GET') {
        return await handleListTutorAssigned(request, env);
      }
      if (pathname === '/api/admin/tuition-access') {
        if (request.method === 'GET') return await handleListTuitionSubscribers(request, env, url);
        if (request.method === 'POST') return await handleAdminGrantTuitionMonths(request, env);
      }
      const tuitionAccessDelMatch = pathname.match(/^\/api\/admin\/tuition-access\/([^/]+)$/);
      if (tuitionAccessDelMatch && request.method === 'DELETE') {
        return await handleAdminRevokeTuitionAccess(request, env, decodeURIComponent(tuitionAccessDelMatch[1]));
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
      if (pathname === '/api/settings/home-featured-videos') {
        if (request.method === 'GET') return await handleGetHomeFeaturedVideosSettings(request, env);
        if (request.method === 'PUT' || request.method === 'POST') return await handleSaveHomeFeaturedVideosSettings(request, env);
      }

      // --- DUBURI STUDIO VIDEOS, CATEGORIES & ROLE-CONTROLLED COMMENTS API ---
      if (pathname === '/api/videos') {
        if (request.method === 'GET') return await handleListVideos(request, env, url);
        if (request.method === 'POST') return await handleUpsertVideo(request, env, null);
      }
      const vidViewMatch = pathname.match(/^\/api\/videos\/([^/]+)\/view$/);
      if (vidViewMatch && request.method === 'POST') {
        return await handleRecordVideoView(request, env, decodeURIComponent(vidViewMatch[1]));
      }
      const vidReactMatch = pathname.match(/^\/api\/videos\/([^/]+)\/react$/);
      if (vidReactMatch && request.method === 'POST') {
        return await handleReactVideo(request, env, decodeURIComponent(vidReactMatch[1]));
      }
      const vidCmtMatch = pathname.match(/^\/api\/videos\/([^/]+)\/comments$/);
      if (vidCmtMatch) {
        const vKey = decodeURIComponent(vidCmtMatch[1]);
        if (request.method === 'GET') return await handleListVideoComments(request, env, vKey, url);
        if (request.method === 'POST') return await handleCreateVideoComment(request, env, vKey);
      }
      const vidMatch = pathname.match(/^\/api\/videos\/([^/]+)$/);
      if (vidMatch) {
        const vKey = decodeURIComponent(vidMatch[1]);
        if (request.method === 'GET') return await handleGetVideo(request, env, vKey);
        if (request.method === 'PUT' || request.method === 'PATCH') return await handleUpsertVideo(request, env, vKey);
        if (request.method === 'DELETE') return await handleDeleteVideo(request, env, vKey);
      }
      if (pathname === '/api/video-categories') {
        if (request.method === 'GET') return await handleListVideoCategories(request, env);
        if (request.method === 'POST') return await handleAddVideoCategory(request, env);
        if (request.method === 'DELETE') return await handleDeleteVideoCategory(request, env, url);
      }
      if (pathname === '/api/video-comments' && request.method === 'GET') {
        return await handleListAllVideoComments(request, env);
      }
      const vCmtLoveMatch = pathname.match(/^\/api\/video-comments\/([^/]+)\/love$/);
      if (vCmtLoveMatch && request.method === 'POST') {
        return await handleToggleVideoCommentLove(request, env, decodeURIComponent(vCmtLoveMatch[1]));
      }
      const vCmtDelMatch = pathname.match(/^\/api\/video-comments\/([^/]+)$/);
      if (vCmtDelMatch && request.method === 'DELETE') {
        return await handleDeleteVideoComment(request, env, decodeURIComponent(vCmtDelMatch[1]));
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
      if (pathname === '/api/push/public-key' && request.method === 'GET') {
        return await handleGetPushPublicKey(request, env);
      }
      if (pathname === '/api/push/subscribe' && request.method === 'POST') {
        return await handleSubscribePush(request, env);
      }
      if (pathname === '/api/push/unsubscribe' && request.method === 'POST') {
        return await handleUnsubscribePush(request, env);
      }
      if (pathname === '/api/push/test' && request.method === 'POST') {
        return await handleTestPush(request, env);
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
        if (request.method === 'POST') return await handleCreateMessage(request, env, ctx);
      }
      const msgSubmitMatch = pathname.match(/^\/api\/messages\/([^/]+)\/submit-payment$/);
      if (msgSubmitMatch && request.method === 'POST') {
        return await handleSubmitPaymentForm(request, env, decodeURIComponent(msgSubmitMatch[1]), ctx);
      }
      const msgApproveMatch = pathname.match(/^\/api\/messages\/([^/]+)\/approve$/);
      if (msgApproveMatch && request.method === 'POST') {
        return await handleApprovePayment(request, env, decodeURIComponent(msgApproveMatch[1]), ctx);
      }
      const msgDeclineMatch = pathname.match(/^\/api\/messages\/([^/]+)\/decline$/);
      if (msgDeclineMatch && request.method === 'POST') {
        return await handleDeclinePayment(request, env, decodeURIComponent(msgDeclineMatch[1]), ctx);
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
        return await handleCreateComment(request, env, ctx);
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
      const bookReadMatch = pathname.match(/^\/api\/books\/([^/]+)\/read$/);
      if (bookReadMatch && request.method === 'POST') {
        return await handleRecordBookRead(request, env, decodeURIComponent(bookReadMatch[1]));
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
