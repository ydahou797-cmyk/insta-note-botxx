import React from 'react';
import { playSound } from '../sounds';
import { CloseIcon, AlertIcon } from './Icons';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  confirmButtonClass?: string;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title, 
  message, 
  confirmText = 'Confirm Delete', 
  confirmButtonClass = 'bg-red-600 hover:bg-red-700 text-white' 
}) => {
  if (!isOpen) return null;

  const handleClose = () => {
    playSound('close');
    onClose();
  };

  const handleConfirm = () => {
    playSound('delete');
    onConfirm();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex justify-center items-center z-50 p-4 transition-opacity duration-300">
      <div className="bg-gray-800 rounded-2xl shadow-2xl p-8 w-full max-w-md relative animate-fade-in-up border border-red-700/50">
        <button onClick={handleClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors">
          <CloseIcon />
        </button>
        <div className="flex flex-col items-center text-center">
            <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-900/50 mb-4 text-red-400">
                <AlertIcon />
            </div>
            <h3 className="text-2xl font-bold text-white mb-2" id="modal-title">
                {title}
            </h3>
            <div className="text-gray-300">
                <p>{message}</p>
            </div>
        </div>
        <div className="mt-8 flex justify-center space-x-4">
          <button
            type="button"
            onClick={handleClose}
            className="px-6 py-2 rounded-md bg-gray-600 hover:bg-gray-500 text-white font-semibold transition-colors w-full sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={`px-6 py-2 rounded-md font-semibold transition-colors w-full sm:w-auto ${confirmButtonClass}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;