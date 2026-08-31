import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-gray-50 px-6 py-8 text-sm text-gray-500">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p>
          Global Farm Map — model predictions from satellite imagery.{" "}
          <Link to="/about" className="text-brand-600 hover:underline">
            Read the methodology &amp; limitations
          </Link>
          .
        </p>
        <p className="text-gray-400">
          Predictions are estimates, not verified facts.
        </p>
      </div>
    </footer>
  );
}
