import React, { forwardRef } from 'react';
import './Input.css';

const Input = forwardRef(({
  label,
  type = 'text',
  error,
  success,
  helperText,
  placeholder,
  icon,
  iconPosition = 'left',
  size = 'medium',
  variant = 'default',
  disabled = false,
  fullWidth = false,
  className = '',
  ...props
}, ref) => {
  const baseClass = 'input-medical';
  const sizeClass = `input-medical--${size}`;
  const variantClass = `input-medical--${variant}`;
  const stateClass = error ? 'input-medical--error' : success ? 'input-medical--success' : '';
  const fullWidthClass = fullWidth ? 'input-medical--full-width' : '';
  const iconClass = icon ? `input-medical--with-icon input-medical--icon-${iconPosition}` : '';

  const containerClasses = [
    'input-medical-container',
    fullWidthClass,
    className
  ].filter(Boolean).join(' ');

  const inputClasses = [
    baseClass,
    sizeClass,
    variantClass,
    stateClass,
    iconClass
  ].filter(Boolean).join(' ');

  const inputId = props.id || props.name || `input-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div className={containerClasses}>
      {label && (
        <label 
          htmlFor={inputId}
          className={`input-medical__label ${error ? 'input-medical__label--error' : ''}`}
        >
          {label}
          {props.required && <span className="input-medical__required">*</span>}
        </label>
      )}
      
      <div className="input-medical__wrapper">
        {icon && iconPosition === 'left' && (
          <div className="input-medical__icon input-medical__icon--left">
            {icon}
          </div>
        )}
        
        <input
          ref={ref}
          id={inputId}
          type={type}
          className={inputClasses}
          placeholder={placeholder}
          disabled={disabled}
          {...props}
        />
        
        {icon && iconPosition === 'right' && (
          <div className="input-medical__icon input-medical__icon--right">
            {icon}
          </div>
        )}
      </div>
      
      {(error || success || helperText) && (
        <div className={`input-medical__message ${error ? 'input-medical__message--error' : success ? 'input-medical__message--success' : ''}`}>
          {error && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="input-medical__message-icon">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <line x1="15" y1="9" x2="9" y2="15" stroke="currentColor" strokeWidth="2"/>
              <line x1="9" y1="9" x2="15" y2="15" stroke="currentColor" strokeWidth="2"/>
            </svg>
          )}
          {success && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="input-medical__message-icon">
              <path d="M22 11.08V12C21.9988 14.1564 21.3005 16.2547 20.0093 17.9818C18.7182 19.709 16.9033 20.9725 14.8354 21.5839C12.7675 22.1953 10.5573 22.1219 8.53447 21.3746C6.51168 20.6273 4.78465 19.2461 3.61096 17.4371C2.43727 15.628 1.87979 13.4881 2.02168 11.3363C2.16356 9.18455 2.99721 7.13631 4.39828 5.49706C5.79935 3.85781 7.69279 2.71537 9.79619 2.24013C11.8996 1.76488 14.1003 1.98232 16.07 2.86" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <polyline points="22,4 12,14.01 9,11.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
          <span>{error || success || helperText}</span>
        </div>
      )}
    </div>
  );
});

Input.displayName = 'Input';

// Componente de Textarea médico
export const Textarea = forwardRef(({
  label,
  error,
  success,
  helperText,
  placeholder,
  size = 'medium',
  rows = 4,
  disabled = false,
  fullWidth = false,
  className = '',
  ...props
}, ref) => {
  const baseClass = 'textarea-medical';
  const sizeClass = `textarea-medical--${size}`;
  const stateClass = error ? 'textarea-medical--error' : success ? 'textarea-medical--success' : '';
  const fullWidthClass = fullWidth ? 'textarea-medical--full-width' : '';

  const containerClasses = [
    'input-medical-container',
    fullWidthClass,
    className
  ].filter(Boolean).join(' ');

  const textareaClasses = [
    baseClass,
    sizeClass,
    stateClass
  ].filter(Boolean).join(' ');

  const textareaId = props.id || props.name || `textarea-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div className={containerClasses}>
      {label && (
        <label 
          htmlFor={textareaId}
          className={`input-medical__label ${error ? 'input-medical__label--error' : ''}`}
        >
          {label}
          {props.required && <span className="input-medical__required">*</span>}
        </label>
      )}
      
      <textarea
        ref={ref}
        id={textareaId}
        className={textareaClasses}
        placeholder={placeholder}
        disabled={disabled}
        rows={rows}
        {...props}
      />
      
      {(error || success || helperText) && (
        <div className={`input-medical__message ${error ? 'input-medical__message--error' : success ? 'input-medical__message--success' : ''}`}>
          {error && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="input-medical__message-icon">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <line x1="15" y1="9" x2="9" y2="15" stroke="currentColor" strokeWidth="2"/>
              <line x1="9" y1="9" x2="15" y2="15" stroke="currentColor" strokeWidth="2"/>
            </svg>
          )}
          {success && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="input-medical__message-icon">
              <path d="M22 11.08V12C21.9988 14.1564 21.3005 16.2547 20.0093 17.9818C18.7182 19.709 16.9033 20.9725 14.8354 21.5839C12.7675 22.1953 10.5573 22.1219 8.53447 21.3746C6.51168 20.6273 4.78465 19.2461 3.61096 17.4371C2.43727 15.628 1.87979 13.4881 2.02168 11.3363C2.16356 9.18455 2.99721 7.13631 4.39828 5.49706C5.79935 3.85781 7.69279 2.71537 9.79619 2.24013C11.8996 1.76488 14.1003 1.98232 16.07 2.86" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <polyline points="22,4 12,14.01 9,11.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
          <span>{error || success || helperText}</span>
        </div>
      )}
    </div>
  );
});

Textarea.displayName = 'Textarea';

// Íconos médicos para inputs - Componentes funcionales
export const MedicalInputIcons = {
  email: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" strokeWidth="2"/>
      <polyline points="22,6 12,13 2,6" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  password: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" stroke="currentColor" strokeWidth="2"/>
      <circle cx="12" cy="16" r="1" stroke="currentColor" strokeWidth="2"/>
      <path d="M7 11V7C7 5.67392 7.52678 4.40215 8.46447 3.46447C9.40215 2.52678 10.6739 2 12 2C13.3261 2 14.5979 2.52678 15.5355 3.46447C16.4732 4.40215 17 5.67392 17 7V11" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  user: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21" stroke="currentColor" strokeWidth="2"/>
      <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  phone: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M22 16.92V19.92C22.0011 20.1985 21.9441 20.4742 21.8325 20.7293C21.7209 20.9845 21.5573 21.2136 21.3521 21.4019C21.1468 21.5901 20.9046 21.7335 20.6407 21.8227C20.3769 21.9119 20.0974 21.9451 19.82 21.92C16.7428 21.5856 13.787 20.5341 11.19 18.85C8.77382 17.3147 6.72533 15.2662 5.19 12.85C3.49998 10.2412 2.44824 7.27099 2.12 4.18C2.09501 3.90347 2.12788 3.62476 2.21649 3.36162C2.3051 3.09849 2.44775 2.85669 2.63482 2.65162C2.82188 2.44655 3.04974 2.28271 3.30372 2.17052C3.55771 2.05833 3.83227 2.00026 4.11 2H7.11C7.59334 1.99522 8.06307 2.16708 8.43099 2.48353C8.79892 2.79999 9.04207 3.23945 9.11 3.72C9.23662 4.68007 9.47144 5.62273 9.81 6.53C9.94454 6.88792 9.9736 7.27691 9.89098 7.65088C9.80837 8.02485 9.61804 8.36811 9.34 8.64L8.09 9.89C9.51355 12.4135 11.5865 14.4864 14.11 15.91L15.36 14.66C15.6319 14.382 15.9751 14.1916 16.3491 14.109C16.7231 14.0264 17.1121 14.0555 17.47 14.19C18.3773 14.5286 19.3199 14.7634 20.28 14.89C20.7658 14.9585 21.2094 15.2032 21.5265 15.5775C21.8437 15.9518 22.0122 16.4296 22 16.92Z" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  search: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2"/>
      <path d="M21 21L16.65 16.65" stroke="currentColor" strokeWidth="2"/>
    </svg>
  ),
  calendar: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" stroke="currentColor" strokeWidth="2"/>
      <line x1="16" y1="2" x2="16" y2="6" stroke="currentColor" strokeWidth="2"/>
      <line x1="8" y1="2" x2="8" y2="6" stroke="currentColor" strokeWidth="2"/>
      <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" strokeWidth="2"/>
    </svg>
  )
};

export default Input;