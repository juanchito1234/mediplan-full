import React from 'react';
import './Card.css';

const Card = ({
  children,
  variant = 'default',
  size = 'medium',
  hover = false,
  shadow = 'medium',
  padding = true,
  className = '',
  ...props
}) => {
  const baseClass = 'card-medical';
  const variantClass = `card-medical--${variant}`;
  const sizeClass = `card-medical--${size}`;
  const shadowClass = `card-medical--shadow-${shadow}`;
  const hoverClass = hover ? 'card-medical--hover' : '';
  const paddingClass = padding ? 'card-medical--padded' : '';

  const classes = [
    baseClass,
    variantClass,
    sizeClass,
    shadowClass,
    hoverClass,
    paddingClass,
    className
  ].filter(Boolean).join(' ');

  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
};

// Componentes adicionales para cards médicas
export const CardHeader = ({ children, className = '', ...props }) => (
  <div className={`card-medical__header ${className}`} {...props}>
    {children}
  </div>
);

export const CardBody = ({ children, className = '', ...props }) => (
  <div className={`card-medical__body ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter = ({ children, className = '', ...props }) => (
  <div className={`card-medical__footer ${className}`} {...props}>
    {children}
  </div>
);

export const CardTitle = ({ children, level = 'h3', className = '', ...props }) => {
  const Tag = level;
  return (
    <Tag className={`card-medical__title ${className}`} {...props}>
      {children}
    </Tag>
  );
};

export const CardDescription = ({ children, className = '', ...props }) => (
  <p className={`card-medical__description ${className}`} {...props}>
    {children}
  </p>
);

// Card especializada para profesionales médicos
export const ProfessionalCard = ({
  name,
  specialty,
  photo,
  email,
  phone,
  status = 'active',
  actions = null,
  className = '',
  ...props
}) => (
  <Card variant="professional" hover className={className} {...props}>
    <CardBody>
      <div className="professional-card__photo">
        {photo ? (
          <img src={photo} alt={name} className="professional-card__image" />
        ) : (
          <div className="professional-card__avatar">
            {name?.charAt(0)?.toUpperCase()}
          </div>
        )}
        <div className={`professional-card__status professional-card__status--${status}`} />
      </div>
      <div className="professional-card__info">
        <CardTitle level="h3" className="professional-card__name">
          {name}
        </CardTitle>
        <CardDescription className="professional-card__specialty">
          {specialty}
        </CardDescription>
        <div className="professional-card__contact">
          {email && (
            <div className="professional-card__contact-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" strokeWidth="2"/>
                <polyline points="22,6 12,13 2,6" stroke="currentColor" strokeWidth="2"/>
              </svg>
              <span>{email}</span>
            </div>
          )}
          {phone && (
            <div className="professional-card__contact-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M22 16.92V19.92C22.0011 20.1985 21.9441 20.4742 21.8325 20.7293C21.7209 20.9845 21.5573 21.2136 21.3521 21.4019C21.1468 21.5901 20.9046 21.7335 20.6407 21.8227C20.3769 21.9119 20.0974 21.9451 19.82 21.92C16.7428 21.5856 13.787 20.5341 11.19 18.85C8.77382 17.3147 6.72533 15.2662 5.19 12.85C3.49998 10.2412 2.44824 7.27099 2.12 4.18C2.09501 3.90347 2.12788 3.62476 2.21649 3.36162C2.3051 3.09849 2.44775 2.85669 2.63482 2.65162C2.82188 2.44655 3.04974 2.28271 3.30372 2.17052C3.55771 2.05833 3.83227 2.00026 4.11 2H7.11C7.59334 1.99522 8.06307 2.16708 8.43099 2.48353C8.79892 2.79999 9.04207 3.23945 9.11 3.72C9.23662 4.68007 9.47144 5.62273 9.81 6.53C9.94454 6.88792 9.9736 7.27691 9.89098 7.65088C9.80837 8.02485 9.61804 8.36811 9.34 8.64L8.09 9.89C9.51355 12.4135 11.5865 14.4864 14.11 15.91L15.36 14.66C15.6319 14.382 15.9751 14.1916 16.3491 14.109C16.7231 14.0264 17.1121 14.0555 17.47 14.19C18.3773 14.5286 19.3199 14.7634 20.28 14.89C20.7658 14.9585 21.2094 15.2032 21.5265 15.5775C21.8437 15.9518 22.0122 16.4296 22 16.92Z" stroke="currentColor" strokeWidth="2"/>
              </svg>
              <span>{phone}</span>
            </div>
          )}
        </div>
      </div>
      {actions && (
        <div className="professional-card__actions">
          {actions}
        </div>
      )}
    </CardBody>
  </Card>
);

export default Card;