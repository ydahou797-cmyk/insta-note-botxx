import React, { useState, useEffect, useCallback } from 'react';
import { ArrowUpIcon, ArrowDownIcon } from './Icons';
import { playSound } from '../sounds';

const ScrollControls: React.FC = () => {
  const [isAtTop, setIsAtTop] = useState(true);

  const handleScroll = useCallback(() => {
    setIsAtTop(window.scrollY < 50);
  }, []);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    // Initial check
    handleScroll();
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [handleScroll]);

  const handleScrollClick = () => {
    playSound('click');
    if (isAtTop) {
      window.scrollTo({
        top: document.body.scrollHeight,
        behavior: 'auto',
      });
    } else {
      window.scrollTo({
        top: 0,
        behavior: 'auto',
      });
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <button
        onClick={handleScrollClick}
        className="p-3 bg-gray-700/80 backdrop-blur-sm text-white rounded-full shadow-lg hover:bg-purple-600 transition-all duration-300"
        aria-label={isAtTop ? "Scroll to bottom" : "Scroll to top"}
      >
        {isAtTop ? (
          <ArrowDownIcon className="h-6 w-6" />
        ) : (
          <ArrowUpIcon className="h-6 w-6" />
        )}
      </button>
    </div>
  );
};

export default ScrollControls;
