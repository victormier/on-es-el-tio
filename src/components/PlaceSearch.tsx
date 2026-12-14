import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { LatLng } from '../domain/geo';
import { nominatimUrl, parseCoordinates, parsePlaces, type Place } from '../domain/places';

type Search =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'results'; places: Place[] }
  | { status: 'empty' }
  | { status: 'error' };

// Nominatim's usage policy allows at most one request per second.
const MIN_GAP_MS = 1000;

export function PlaceSearch({ onPick }: { onPick: (position: LatLng) => void }) {
  const [text, setText] = useState('');
  const [search, setSearch] = useState<Search>({ status: 'idle' });
  const lastRequestAt = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const open = search.status !== 'idle' && search.status !== 'loading';
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setSearch({ status: 'idle' });
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const pick = (position: LatLng) => {
    setSearch({ status: 'idle' });
    inputRef.current?.blur();
    onPick({ lat: position.lat, lng: position.lng });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const query = text.trim();
    if (!query || search.status === 'loading') return;
    const coordinates = parseCoordinates(query);
    if (coordinates) return pick(coordinates);
    if (Date.now() - lastRequestAt.current < MIN_GAP_MS) return;
    lastRequestAt.current = Date.now();
    inputRef.current?.blur();
    setSearch({ status: 'loading' });
    try {
      const response = await fetch(nominatimUrl(query));
      if (!response.ok) throw new Error(`Nominatim ${response.status}`);
      const places = parsePlaces(await response.json());
      setSearch(places.length > 0 ? { status: 'results', places } : { status: 'empty' });
    } catch {
      setSearch({ status: 'error' });
    }
  };

  const handleChange = (value: string) => {
    setText(value);
    if (search.status !== 'loading') setSearch({ status: 'idle' });
  };

  return (
    <div className="place-search" ref={rootRef}>
      <form className="place-search__form" role="search" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          className="place-search__input"
          type="search"
          enterKeyHint="search"
          placeholder="Cerca un lloc o adreça…"
          aria-label="Cerca un lloc o adreça"
          value={text}
          onChange={(e) => handleChange(e.target.value)}
        />
        <button type="submit" className="btn btn--gold btn--icon place-search__go" aria-label="Cerca" disabled={search.status === 'loading'}>
          <span aria-hidden="true">{search.status === 'loading' ? '⏳' : '🔍'}</span>
        </button>
      </form>
      <SearchOutcome search={search} onPick={pick} />
    </div>
  );
}

function SearchOutcome({ search, onPick }: { search: Search; onPick: (place: Place) => void }) {
  switch (search.status) {
    case 'idle':
      return null;
    case 'loading':
      return <p className="place-search__panel" role="status">Buscant… 🔎</p>;
    case 'empty':
      return <p className="place-search__panel" role="status">No hem trobat cap lloc amb aquest nom. Prova-ho d’una altra manera! 🤔</p>;
    case 'error':
      return <p className="place-search__panel place-search__panel--error" role="status">Ara mateix no podem cercar. Revisa la connexió i torna-ho a provar. 📡</p>;
    case 'results':
      return (
        <ul className="place-search__panel place-search__results">
          {search.places.map((place) => (
            <li key={`${place.lat},${place.lng}`}>
              <button type="button" className="place-search__result" onClick={() => onPick(place)}>
                <strong>{place.name}</strong>
                {place.detail && <small>{place.detail}</small>}
              </button>
            </li>
          ))}
        </ul>
      );
  }
}
