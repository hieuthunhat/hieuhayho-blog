import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import Nav from '@/components/layout/nav';
import Footer from '@/components/layout/footer';
import RouteArea from '@/components/layout/route-area';
import SheetThread from '@/components/layout/sheet-thread';
import { AuthProvider } from '@/lib/auth-provider';
import RequireAdmin from '@/components/admin/require-admin';
import { EditorSkeleton } from '@/components/admin/admin-states';
import Home from '@/routes/home';
import Blogs from '@/routes/blogs';
import BlogDetail from '@/routes/blog-detail';
import Contact from '@/routes/contact';
import NotFound from '@/routes/not-found';
import AdminLogin from '@/routes/admin/login';
import AdminDashboard from '@/routes/admin/index';
import AdminProjects from '@/routes/admin/projects';
import AdminProjectEditor from '@/routes/admin/project-editor';
import AdminMessages from '@/routes/admin/messages';
import AdminIntro from '@/routes/admin/intro';
// Tiptap is heavy and only admins need it: keep it out of the public bundle.
const AdminPostEditor = lazy(() => import('@/routes/admin/post-editor'));
const editorFallback = <EditorSkeleton />;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <RouteArea />
        <SheetThread />
        <Nav />
        <main className="mx-auto max-w-7xl px-6 pb-16 sm:px-8 pt-4 in-data-[layout=full]:max-w-none in-data-[layout=full]:p-0!">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/blogs" element={<Blogs />} />
            <Route path="/blogs/:slug" element={<BlogDetail />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminDashboard />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/posts/new"
              element={
                <RequireAdmin>
                  <Suspense fallback={editorFallback}>
                    <AdminPostEditor mode="new" />
                  </Suspense>
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/posts/:slug/edit"
              element={
                <RequireAdmin>
                  <Suspense fallback={editorFallback}>
                    <AdminPostEditor mode="edit" />
                  </Suspense>
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/projects"
              element={
                <RequireAdmin>
                  <AdminProjects />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/projects/new"
              element={
                <RequireAdmin>
                  <AdminProjectEditor mode="new" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/projects/:slug/edit"
              element={
                <RequireAdmin>
                  <AdminProjectEditor mode="edit" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/messages"
              element={
                <RequireAdmin>
                  <AdminMessages />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/intro"
              element={
                <RequireAdmin>
                  <AdminIntro />
                </RequireAdmin>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
        <Toaster />
      </BrowserRouter>
    </AuthProvider>
  );
}
