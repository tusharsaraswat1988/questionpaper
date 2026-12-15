import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HomeScreen, PaperDetailsScreen, QuestionUploadScreen, DocumentAnalysisScreen, QuestionReviewScreen, PaperAuditScreen, PaperPreviewScreen, ExportScreen, RecentPapersScreen } from './screens';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/recent" element={<RecentPapersScreen />} />
        <Route path="/paper/details" element={<PaperDetailsScreen />} />
        <Route path="/paper/:id/upload" element={<QuestionUploadScreen />} />
        <Route path="/paper/:id/analysis" element={<DocumentAnalysisScreen />} />
        <Route path="/paper/:id/review" element={<QuestionReviewScreen />} />
        <Route path="/paper/:id/audit" element={<PaperAuditScreen />} />
        <Route path="/paper/:id/preview" element={<PaperPreviewScreen />} />
        <Route path="/paper/:id/export" element={<ExportScreen />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;