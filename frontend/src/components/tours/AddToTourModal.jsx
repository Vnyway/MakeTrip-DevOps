import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../lib/errors';
import { addTourItem, listTours, updateTour } from '../../features/tours/tours.api';

/** Local-safe date arithmetic — no toISOString to avoid UTC shift */
function localDateStr(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function dateToDayNumber(startDate, chosenDate) {
  const start = new Date(`${startDate}T00:00:00`);
  const chosen = new Date(`${chosenDate}T00:00:00`);
  const diff = Math.round((chosen - start) / 86400000);
  return diff + 1;
}

/** Returns today as YYYY-MM-DD in local time */
function todayStr() {
  return localDateStr(new Date());
}

const SEAT_CLASSES = [
  { value: 'economy', label: 'Economy' },
  { value: 'business', label: 'Business' },
  { value: 'first', label: 'First Class' },
];

export function AddToTourModal({ service, open, onClose }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    tourId: '',
    chosen_date: '',
    checkout_date: '',
    scheduled_time: '',
    seat_class: 'economy',
    quantity: 1,
    note: '',
  });

  const kind = service?.kind;

  const toursQuery = useQuery({
    queryKey: ['tours'],
    queryFn: listTours,
    enabled: open,
  });

  const selectedTour = useMemo(
    () => (toursQuery.data || []).find((t) => t.id === form.tourId) ?? null,
    [toursQuery.data, form.tourId],
  );
  const tourStartDate = selectedTour?.start_date ? String(selectedTour.start_date).slice(0, 10) : null;

  /** Effective start date for min constraint: tour's start_date or today */
  const minDate = tourStartDate || todayStr();

  const setTourStartDateMutation = useMutation({
    mutationFn: ({ id, body }) => updateTour(id, body),
    onError: () => {},
  });

  const addMutation = useMutation({
    mutationFn: async (payload) => addTourItem(payload.tourId, payload.body),
    onSuccess: async (_, variables) => {
      toast.success('Added to tour.');
      onClose();
      setForm({ tourId: '', chosen_date: '', checkout_date: '', scheduled_time: '', seat_class: 'economy', quantity: 1, note: '' });
      await queryClient.invalidateQueries({ queryKey: ['tours'] });
      await queryClient.invalidateQueries({ queryKey: ['tour', variables.tourId] });
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Could not add item to tour.')),
  });

  if (!open || !service) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.tourId) { toast.error('Select a tour first.'); return; }
    if (!form.chosen_date) { toast.error('Please select a date.'); return; }

    let effectiveStartDate = tourStartDate;

    // If tour has no start_date, use chosen_date as start_date (Day 1)
    if (!effectiveStartDate) {
      effectiveStartDate = form.chosen_date;
      try {
        await setTourStartDateMutation.mutateAsync({ id: form.tourId, body: { start_date: effectiveStartDate } });
        await queryClient.invalidateQueries({ queryKey: ['tours'] });
      } catch {
        // non-fatal: proceed anyway
      }
    }

    const dayNum = dateToDayNumber(effectiveStartDate, form.chosen_date);
    if (dayNum < 1) { toast.error('Date must be on or after tour start date.'); return; }

    const body = {
      service_id: service.id,
      day_number: dayNum,
      quantity: Number(form.quantity),
      note: form.note || null,
    };

    if (kind === 'hotel' && form.checkout_date) {
      const endDay = dateToDayNumber(effectiveStartDate, form.checkout_date);
      if (endDay <= dayNum) { toast.error('Check-out must be after check-in.'); return; }
      body.end_day_number = endDay;
    }

    if ((kind === 'restaurant' || kind === 'activity' || kind === 'flight') && form.scheduled_time) {
      body.scheduled_time = form.scheduled_time;
    }

    addMutation.mutate({ tourId: form.tourId, body });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand/35 p-4">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-mint-200 bg-white shadow-card">
        <div className="flex items-start justify-between border-b border-mint-200 p-5">
          <div>
            <h3 className="text-2xl font-semibold text-brand">Add to Tour</h3>
            <p className="text-sm text-accent">{service.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-accent hover:bg-mint-100"
          >
            <X size={16} />
          </button>
        </div>

        <form className="space-y-4 p-5" onSubmit={handleSubmit}>
          {/* Tour selector */}
          <div>
            <label className="mb-1 block text-sm font-medium text-brand" htmlFor="tourSelect">Tour</label>
            <select
              id="tourSelect"
              value={form.tourId}
              onChange={(e) => setForm((p) => ({ ...p, tourId: e.target.value }))}
              className="w-full rounded-lg border border-mint-200 bg-surface px-3 py-2 text-sm text-brand"
            >
              <option value="">Select tour</option>
              {(toursQuery.data || []).map((tour) => (
                <option key={tour.id} value={tour.id}>
                  {tour.title}
                  {tour.start_date ? ` (starts ${String(tour.start_date).slice(0, 10)})` : ''}
                </option>
              ))}
            </select>
            {form.tourId && !tourStartDate && (
              <p className="mt-1 text-xs text-accent">
                This tour has no start date — the date you pick will become Day 1.
              </p>
            )}
          </div>

          {/* Hotel: check-in + check-out */}
          {kind === 'hotel' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-xs text-accent">
                Check-in Date
                <input
                  type="date"
                  required
                  min={minDate}
                  value={form.chosen_date}
                  onChange={(e) => setForm((p) => ({ ...p, chosen_date: e.target.value }))}
                  className="w-full rounded-lg border border-mint-200 bg-surface px-3 py-2 text-sm text-brand"
                />
              </label>
              <label className="grid gap-1 text-xs text-accent">
                Check-out Date
                <input
                  type="date"
                  min={form.chosen_date || minDate}
                  value={form.checkout_date}
                  onChange={(e) => setForm((p) => ({ ...p, checkout_date: e.target.value }))}
                  className="w-full rounded-lg border border-mint-200 bg-surface px-3 py-2 text-sm text-brand"
                />
              </label>
            </div>
          )}

          {/* Restaurant / Activity: date + time */}
          {(kind === 'restaurant' || kind === 'activity') && (
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-1 text-xs text-accent">
                Date
                <input
                  type="date"
                  required
                  min={minDate}
                  value={form.chosen_date}
                  onChange={(e) => setForm((p) => ({ ...p, chosen_date: e.target.value }))}
                  className="w-full rounded-lg border border-mint-200 bg-surface px-3 py-2 text-sm text-brand"
                />
              </label>
              <label className="grid gap-1 text-xs text-accent">
                Time (optional)
                <input
                  type="time"
                  value={form.scheduled_time}
                  onChange={(e) => setForm((p) => ({ ...p, scheduled_time: e.target.value }))}
                  className="w-full rounded-lg border border-mint-200 bg-surface px-3 py-2 text-sm text-brand"
                />
              </label>
            </div>
          )}

          {/* Flight: date + time + seat class */}
          {kind === 'flight' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1 text-xs text-accent">
                  Departure Date
                  <input
                    type="date"
                    required
                    min={minDate}
                    value={form.chosen_date}
                    onChange={(e) => setForm((p) => ({ ...p, chosen_date: e.target.value }))}
                    className="w-full rounded-lg border border-mint-200 bg-surface px-3 py-2 text-sm text-brand"
                  />
                </label>
                <label className="grid gap-1 text-xs text-accent">
                  Departure Time
                  <input
                    type="time"
                    value={form.scheduled_time}
                    onChange={(e) => setForm((p) => ({ ...p, scheduled_time: e.target.value }))}
                    className="w-full rounded-lg border border-mint-200 bg-surface px-3 py-2 text-sm text-brand"
                  />
                </label>
              </div>
              <div>
                <label className="mb-1 block text-xs text-accent">Seat Class</label>
                <div className="flex gap-2">
                  {SEAT_CLASSES.map((sc) => (
                    <button key={sc.value} type="button"
                      onClick={() => setForm((p) => ({ ...p, seat_class: sc.value }))}
                      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        form.seat_class === sc.value
                          ? 'border-brand bg-brand text-white'
                          : 'border-mint-200 bg-surface text-brand hover:border-brand'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Fallback for unknown kinds */}
          {!kind && (
            <label className="grid gap-1 text-xs text-accent">
              Date
              <input
                type="date"
                required
                min={minDate}
                value={form.chosen_date}
                onChange={(e) => setForm((p) => ({ ...p, chosen_date: e.target.value }))}
                className="w-full rounded-lg border border-mint-200 bg-surface px-3 py-2 text-sm text-brand"
              />
            </label>
          )}

          {/* Quantity */}
          <label className="grid gap-1 text-xs text-accent">
            Quantity
            <input
              type="number"
              min={1}
              value={form.quantity}
              onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
              className="w-full rounded-lg border border-mint-200 bg-surface px-3 py-2 text-sm text-brand"
            />
          </label>

          {/* Note */}
          <div>
            <label className="mb-1 block text-sm font-medium text-brand" htmlFor="tourNote">Note</label>
            <textarea
              id="tourNote"
              value={form.note}
              onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
              className="min-h-20 w-full rounded-lg border border-mint-200 bg-surface px-3 py-2 text-sm text-brand"
              placeholder="Optional note"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button type="button" className="btn-soft" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={addMutation.isPending}>
              {addMutation.isPending ? 'Adding...' : 'Add to Tour'}
            </button>
          </div>

          {!toursQuery.isLoading && !(toursQuery.data || []).length && (
            <p className="text-xs text-accent">No tours found. Create a tour first on the Tours page.</p>
          )}
        </form>
      </div>
    </div>
  );
}
