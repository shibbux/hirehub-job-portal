const CLASS_BY_STATUS = {
  Applied: 'badge-applied',
  Shortlisted: 'badge-shortlisted',
  Rejected: 'badge-rejected',
  Interview: 'badge-interview',
};

export default function StatusBadge({ status }) {
  return <span className={`badge ${CLASS_BY_STATUS[status] || 'badge-applied'}`}>{status}</span>;
}
