import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SearchIcon } from './icons';

export function SearchBox() {
  const navigate = useNavigate();
  const location = useLocation();
  const initial = location.pathname === '/search' ? (new URLSearchParams(location.search).get('q') ?? '') : '';
  const [value, set_value] = useState(initial);

  const handle_submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = value.trim();
    if (query.length < 2) return;
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <form className="search_box" role="search" onSubmit={handle_submit}>
      <input
        type="search"
        name="q"
        value={value}
        maxLength={100}
        autoComplete="off"
        placeholder="Search Foods"
        aria-label="Search categories, brands and products"
        onChange={(event) => set_value(event.target.value)}
      />
      <button type="submit" className="search_submit" aria-label="Search" disabled={value.trim().length < 2}>
        <SearchIcon />
      </button>
    </form>
  );
}
