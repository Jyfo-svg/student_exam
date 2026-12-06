export default function AdminPageHeading({ eyebrow, title, description, actions }) {
  return (
    <div className="admin-page-heading">
      <div>
        <span className="section-kicker">{eyebrow}</span>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="admin-heading-actions">{actions}</div>}
    </div>
  )
}
