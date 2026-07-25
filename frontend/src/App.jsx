import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Link, NavLink, Navigate, useLocation, useNavigate } from "react-router-dom";
import NavBar from "./components/NavBar";
import Login      from "./pages/Login";
import Admin      from "./pages/Admin";
import Learn      from "./pages/Learn";
import Home       from "./pages/Home";
import Vocabulary from "./pages/Vocabulary";
import Stories from "./pages/Stories";
import AdminStories from "./pages/AdminStories";
import { isLoggedIn as hasAuthToken, clearTokens } from "./api";
import CourseJournal from "./pages/CourseJournal"; 
import CourseJournalDetail from "./pages/CourseJournalDetail"; 
import AdminCourseJournal from "./pages/AdminCourseJournal";
import CefrTest from "./pages/CefrTest";       

function RequireAuth({ children }) {
  return hasAuthToken() ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <NavBar />
      <Routes>
        <Route path="/"           element={<Home />} />
        <Route path="/vocabulary" element={<Vocabulary />} />
        <Route path="/learn"      element={<Learn />} />
        <Route path="/login"      element={<Login />} />
        <Route path="/admin"      element={<RequireAuth><Admin /></RequireAuth>} />
        <Route path="/stories" element={<Stories />} />
        <Route path="/admin/stories" element={<RequireAuth><AdminStories /></RequireAuth>} />
        <Route path="/course-journal" element={<CourseJournal />} /> 
        <Route path="/course-journal/:slug" element={<CourseJournalDetail />} />
        <Route path="/admin/course-journal" element={ <RequireAuth> <AdminCourseJournal /> </RequireAuth> } />
        <Route path="/cefr-test" element={<CefrTest />} />  
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
