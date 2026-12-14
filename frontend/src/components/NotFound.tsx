import { Link } from "react-router-dom";

function NotFound() {
  return (
    <main className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-gray-100">
      <h1 className="text-6xl font-bold text-blue-600 mb-4">404</h1>
      <h2 className="text-2xl font-bold text-gray-800 mb-2">Page not found</h2>
      <p className="text-gray-600 mb-6">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/"
        className="px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-800 transition-colors"
      >
        Back to Home
      </Link>
    </main>
  );
}

export default NotFound;
