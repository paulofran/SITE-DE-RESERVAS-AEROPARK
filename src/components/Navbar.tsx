import { Link } from "react-router-dom";

export function Navbar() {
  return (
    <nav className="bg-black py-4 px-6 shadow-md">
      <div className="max-w-7xl mx-auto">
        <Link to="/" className="block w-fit">
          <img 
            src="/logo-aeropark.png" 
            alt="AeroPark Confins" 
            className="h-12 md:h-16"
          />
        </Link>
      </div>
    </nav>
  );
} 