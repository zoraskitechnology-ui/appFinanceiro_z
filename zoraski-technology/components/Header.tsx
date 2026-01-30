
import React from 'react';
import { supabase } from '../services/supabaseClient';

const Header: React.FC = () => {
  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <header className="bg-gray-800/50 backdrop-blur-sm shadow-lg sticky top-0 z-10">
      <div className="container mx-auto px-4 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-cyan-400 mr-3" viewBox="0 0 24 24" fill="currentColor">
            <path d="M21 4H8l-5 8h11l-4 8H21l-9-8 9-8z" />
          </svg>
          <h1 className="text-2xl font-bold text-white">
            Zoraski <span className="text-cyan-400">Technology</span>
          </h1>
        </div>
        <button
          onClick={handleLogout}
          className="bg-gray-700 hover:bg-red-500/80 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center space-x-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
          </svg>
          <span>Sair</span>
        </button>
      </div>
    </header>
  );
};

export default Header;
