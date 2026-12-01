const TYPES = ['', 'Full-time', 'Part-time', 'Contract', 'Internship'];
const LOCATIONS = ['', 'Remote', 'Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Gurugram', 'Chennai', 'Kolkata'];

export default function FilterBar({ filters, onChange }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value, page: 1 });

  return (
    <form className="filter-bar" onSubmit={(e) => e.preventDefault()}>
      <input
        type="search"
        placeholder="Search by title, company or skill…"
        value={filters.keyword}
        onChange={set('keyword')}
        aria-label="Keyword"
      />
      <select value={filters.location} onChange={set('location')} aria-label="Location">
        {LOCATIONS.map((loc) => (
          <option key={loc || 'all'} value={loc}>
            {loc || 'All locations'}
          </option>
        ))}
      </select>
      <select value={filters.type} onChange={set('type')} aria-label="Job type">
        {TYPES.map((t) => (
          <option key={t || 'all'} value={t}>
            {t || 'All types'}
          </option>
        ))}
      </select>
    </form>
  );
}
