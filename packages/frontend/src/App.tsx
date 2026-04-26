import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar.tsx';
import HRTPage from './components/HRTPage.tsx';

const JournalPage     = lazy(() => import('./components/journal/JournalPage.tsx'));
const VoicePage       = lazy(() => import('./components/voice/VoicePage.tsx'));
const ResourcesPage   = lazy(() => import('./components/resources/ResourcesPage.tsx'));
const CollectionsPage = lazy(() => import('./components/collections/CollectionsPage.tsx'));
const UserReferencesPage = lazy(() => import('./components/user/UserReferencesPage.tsx'));

export default function App() {
  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <Suspense fallback={<div className="page-loading">Loading…</div>}>
          <Routes>
            <Route path="/"             element={<Navigate to="/hrt" replace />} />
            <Route path="/hrt"          element={<HRTPage />} />
            <Route path="/journal"      element={<JournalPage />} />
            <Route path="/voice"        element={<VoicePage />} />
            <Route path="/resources"    element={<ResourcesPage />} />
            <Route path="/collections"  element={<CollectionsPage />} />
            <Route path="/collections/:id" element={<CollectionsPage />} />
            <Route path="/user-references" element={<UserReferencesPage />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
