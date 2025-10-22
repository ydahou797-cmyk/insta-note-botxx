import React, { useState, useEffect, useRef } from 'react';
import { playSound } from '../sounds';
import { PlusIcon, ClipboardListIcon, ArrowDownIcon } from './Icons';

interface AddAccountButtonProps {
  onAddSingle: () => void;
  onBulkAdd: () => void;
}

const AddAccountButton: React.FC<AddAccountButtonProps> = ({ onAddSingle, onBulkAdd }) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [wrapperRef]);
  
  const handleToggle = () => {
    playSound('click');
    setIsOpen(prev => !prev);
  }

  const handleAddSingleClick = () => {
    onAddSingle();
    setIsOpen(false);
  }

  const handleBulkAddClick = () => {
    onBulkAdd();
    setIsOpen(false);
  }


  return (
    <div className="relative inline-flex rounded-md shadow-sm" ref={wrapperRef}>
      <button 
        onClick={handleAddSingleClick} 
        className="flex items-center justify-center gap-2 pl-4 pr-3 py-2 rounded-l-md bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900"
      >
        <PlusIcon />
        <span>Add Account</span>
      </button>
      
      <div className="-ml-px relative block">
        <button
          onClick={handleToggle}
          aria-haspopup="true"
          aria-expanded={isOpen}
          className="h-full px-2 py-2 rounded-r-md bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold transition-all transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900 border-l border-purple-500/50"
        >
          <span className="sr-only">Open options</span>
          <ArrowDownIcon className="h-5 w-5" />
        </button>
      </div>

      {isOpen && (
        <div 
          className="origin-top-right absolute right-0 mt-12 w-56 rounded-md shadow-lg bg-gray-800 ring-1 ring-black ring-opacity-5 z-20 animate-fade-in-up-sm border border-gray-700" 
          role="menu" 
          aria-orientation="vertical" 
          aria-labelledby="options-menu"
        >
          <div className="py-1" role="none">
            <button
              onClick={handleAddSingleClick}
              className="w-full text-left flex items-center gap-3 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
              role="menuitem"
            >
              <PlusIcon className="h-5 w-5" />
              Add Single Account
            </button>
            <button
              onClick={handleBulkAddClick}
              className="w-full text-left flex items-center gap-3 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
              role="menuitem"
            >
              <ClipboardListIcon className="h-5 w-5" />
              Bulk Add Accounts
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddAccountButton;
