import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api.js';
import { formatINR, formatShortDate } from '../../lib/formatters.js';
import { Avatar } from '../../components/ui/Avatar.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { InlineError } from '../../components/ui/InlineError.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { CardSkeleton } from '../../components/ui/Skeleton.jsx';

const SORT_OPTIONS = [
  { value: 'rating', label: 'Highest rated' },
  { value: 'fees_asc', label: 'Consultation fee: low to high' },
  { value: 'experience', label: 'Most experienced' },
];

const AVAILABILITY_OPTIONS = [
  { value: '', label: 'Any upcoming day' },
  { value: 'today', label: 'Available today' },
  { value: 'tomorrow', label: 'Available tomorrow' },
];

export function FindDoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [specializations, setSpecializations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [selectedSpec, setSelectedSpec] = useState('');
  const [sort, setSort] = useState('rating');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filters, setFilters] = useState({
    minExperience: '',
    minRating: '',
    minFee: '',
    maxFee: '',
    availability: '',
  });

  useEffect(() => {
    api
      .get('/doctors/specializations')
      .then((res) => setSpecializations(res.data.specializations || []))
      .catch(() => setSpecializations([]));
  }, []);

  const fetchDoctors = useCallback(
    async (pageNum = 1, append = false) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const params = {
          page: pageNum,
          limit: 10,
          sort,
        };
        if (search) params.search = search;
        if (selectedSpec) params.specialization = selectedSpec;
        if (filters.minExperience) params.minExperience = filters.minExperience;
        if (filters.minRating) params.minRating = filters.minRating;
        if (filters.minFee) params.minFee = filters.minFee;
        if (filters.maxFee) params.maxFee = filters.maxFee;
        if (filters.availability) params.availability = filters.availability;

        const { data } = await api.get('/doctors', { params });
        setDoctors((prev) => (append ? [...prev, ...data.data] : data.data));
        setPagination(data.pagination);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Could not load doctors.'));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [search, selectedSpec, sort, filters]
  );

  useEffect(() => {
    fetchDoctors(1, false);
  }, [fetchDoctors]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
  };

  const resetAll = () => {
    setSearchInput('');
    setSearch('');
    setSelectedSpec('');
    setSort('rating');
    setFilters({
      minExperience: '',
      minRating: '',
      minFee: '',
      maxFee: '',
      availability: '',
    });
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <section className="space-y-5 text-left">
      <div className="border-b border-border pb-4">
        <h1 className="text-2xl font-medium text-ink">Find doctors</h1>
        <p className="mt-1 text-sm text-muted">
          Search by doctor name, department, or symptoms such as fever, chest pain, or
          skin rash.
        </p>
      </div>

      {/* Search + Sort + Filter trigger */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-1 items-center gap-2"
        >
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted"
              strokeWidth={1.5}
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search doctor or symptom (e.g. fever, chest pain, migraine)"
              className="w-full rounded border border-border bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-56">
            <Select
              aria-label="Sort doctors"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              options={SORT_OPTIONS}
            />
          </div>
          <Button
            variant="secondary"
            onClick={() => setDrawerOpen(true)}
          >
            <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Button>
        </div>
      </div>

      {/* Specialization chips from API */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedSpec('')}
          className={`rounded border px-3 py-1 text-xs font-medium transition-colors ${
            selectedSpec === ''
              ? 'border-primary bg-primary text-surface'
              : 'border-border bg-surface text-muted hover:text-ink'
          }`}
        >
          All departments
        </button>
        {specializations.map((spec) => (
          <button
            key={spec}
            type="button"
            onClick={() => setSelectedSpec(spec)}
            className={`rounded border px-3 py-1 text-xs font-medium transition-colors ${
              selectedSpec === spec
                ? 'border-primary bg-primary text-surface'
                : 'border-border bg-surface text-muted hover:text-ink'
            }`}
          >
            {spec}
          </button>
        ))}
      </div>

      <InlineError message={error} onRetry={() => fetchDoctors(1, false)} />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : doctors.length === 0 ? (
        <EmptyState
          title="No doctors matched your filters"
          description="Try clearing your search or widening fee and experience filters."
          action={
            <Button variant="secondary" onClick={resetAll}>
              Reset filters
            </Button>
          }
        />
      ) : (
        <>
          <p className="text-xs tabular-nums text-muted">
            Showing {doctors.length} of {pagination.total} available doctors
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            {doctors.map((doc) => (
              <article
                key={doc.id}
                className="flex flex-col justify-between rounded border border-border bg-surface p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Avatar name={doc.name} size="md" />
                    <div>
                      <h2 className="text-lg font-medium text-ink">{doc.name}</h2>
                      <p className="text-xs font-medium text-primary">
                        {doc.specialization}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {doc.qualifications} · {doc.experienceYears} yrs exp.
                      </p>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded border border-border bg-bg px-2 py-0.5 text-xs font-medium tabular-nums text-ink">
                    <Star className="h-3.5 w-3.5 text-status-ochre" strokeWidth={1.5} />
                    {Number(doc.rating).toFixed(1)}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5 text-xs">
                  <div className="space-y-0.5">
                    <p className="text-muted">
                      Fee{' '}
                      <span className="font-medium tabular-nums text-ink">
                        {formatINR(doc.consultationFee)}
                      </span>
                    </p>
                    <p className="inline-flex items-center gap-1 text-muted">
                      <Calendar className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
                      {doc.nextAvailableSlot ? (
                        <span className="font-mono text-ink">
                          Next: {formatShortDate(doc.nextAvailableSlot.date)}{' '}
                          {doc.nextAvailableSlot.time}
                        </span>
                      ) : (
                        <span>No slots in next 14 days</span>
                      )}
                    </p>
                  </div>

                  <Link
                    to={`/patient/doctors/${doc.id}`}
                    className="inline-flex items-center rounded border border-primary bg-primary px-3.5 py-1.5 text-xs font-medium text-surface hover:bg-primary/90"
                  >
                    View &amp; book
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {pagination.page < pagination.totalPages ? (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                loading={loadingMore}
                onClick={() => fetchDoctors(pagination.page + 1, true)}
              >
                Load more doctors
              </Button>
            </div>
          ) : null}
        </>
      )}

      {/* Filter drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-ink/30"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-full max-w-sm flex-col justify-between border-l border-border bg-surface p-5 text-left">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-lg font-medium text-ink">Filter doctors</h2>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded border border-border p-1 text-muted hover:text-ink"
                  aria-label="Close filters"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>

              <Select
                label="Availability"
                value={filters.availability}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, availability: e.target.value }))
                }
                options={AVAILABILITY_OPTIONS}
              />

              <Input
                label="Minimum experience (years)"
                type="number"
                min="0"
                placeholder="e.g. 5"
                value={filters.minExperience}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, minExperience: e.target.value }))
                }
              />

              <Input
                label="Minimum rating (0–5)"
                type="number"
                step="0.5"
                min="0"
                max="5"
                placeholder="e.g. 4"
                value={filters.minRating}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, minRating: e.target.value }))
                }
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Min fee (INR)"
                  type="number"
                  min="0"
                  placeholder="500"
                  value={filters.minFee}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, minFee: e.target.value }))
                  }
                />
                <Input
                  label="Max fee (INR)"
                  type="number"
                  min="0"
                  placeholder="1000"
                  value={filters.maxFee}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, maxFee: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
              <Button variant="secondary" onClick={resetAll}>
                Clear all
              </Button>
              <Button onClick={() => setDrawerOpen(false)}>Apply</Button>
            </div>
          </aside>
        </div>
      ) : null}
    </section>
  );
}
