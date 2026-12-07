// Screen 8: Curated Self-Help Resource Library.
// Searchable/filterable articles, breathing exercises, and Sri Lankan helplines with Save & Helpful rating.

import { useEffect, useState } from 'react';
import {
  Search,
  Bookmark,
  ThumbsUp,
  Phone,
  BookOpen,
  Wind,
  ExternalLink,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import Card from '../components/ui/Card';
import apiClient from '../api/client';

const CATEGORY_FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'ARTICLE', label: 'Articles' },
  { id: 'EXERCISE', label: 'Exercises' },
  { id: 'HELPLINE', label: 'Helplines' },
  { id: 'SAVED', label: 'Saved' },
];

export default function ResourceLibraryPage() {
  const [resources, setResources] = useState([]);
  const [selectedResource, setSelectedResource] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadResources = async (q = searchQuery, filter = activeFilter) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (['ARTICLE', 'EXERCISE', 'HELPLINE'].includes(filter)) {
        params.set('category', filter);
      }
      if (filter === 'SAVED') {
        params.set('savedOnly', 'true');
      }

      const res = await apiClient.get(`/resources?${params.toString()}`);
      setResources(res.data.resources);
      if (res.data.resources.length > 0) {
        setSelectedResource((prev) => {
          const match = prev && res.data.resources.find((r) => r.id === prev.id);
          return match || res.data.resources[0];
        });
      } else {
        setSelectedResource(null);
      }
    } catch (err) {
      setError('Unable to load resources right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResources('', 'ALL');
  }, []);

  const handleFilterChange = (filterId) => {
    setActiveFilter(filterId);
    loadResources(searchQuery, filterId);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadResources(searchQuery, activeFilter);
  };

  const handleToggleSave = async (resourceId) => {
    try {
      const res = await apiClient.post(`/resources/${resourceId}/save`);
      setResources((prev) =>
        prev.map((r) => (r.id === resourceId ? { ...r, isSaved: res.data.isSaved } : r))
      );
      if (selectedResource?.id === resourceId) {
        setSelectedResource((prev) => ({ ...prev, isSaved: res.data.isSaved }));
      }
    } catch (err) {
      setError('Could not update saved resource.');
    }
  };

  const handleMarkHelpful = async (resourceId) => {
    try {
      const res = await apiClient.post(`/resources/${resourceId}/helpful`);
      setResources((prev) =>
        prev.map((r) =>
          r.id === resourceId
            ? { ...r, helpfulCount: res.data.helpfulCount, markedHelpful: true }
            : r
        )
      );
      if (selectedResource?.id === resourceId) {
        setSelectedResource((prev) => ({
          ...prev,
          helpfulCount: res.data.helpfulCount,
          markedHelpful: true,
        }));
      }
    } catch (err) {
      setError('Could not record helpful feedback.');
    }
  };

  const helplines = resources.filter((r) => r.category === 'HELPLINE');

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        {/* Header & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-on-surface">Curated Resource Library</h1>
            <p className="text-sm text-on-surface-muted mt-0.5">
              Practical guides, calming exercises, and verified Sri Lankan helplines.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-on-surface-muted absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search guides, sleep, exams..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface-card text-on-surface border border-outline-variant focus:border-teal-deep focus:ring-2 focus:ring-soft-teal/40 focus:outline-none text-sm"
            />
          </form>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_FILTERS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => handleFilterChange(chip.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                activeFilter === chip.id
                  ? 'bg-soft-teal text-[#00201C]'
                  : 'bg-surface-card border border-outline-variant text-on-surface hover:border-soft-teal'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-lg bg-alert-amber-tint border border-alert-amber px-4 py-3 text-sm text-[#291800]">
            {error}
          </div>
        )}

        {/* Cards Grid */}
        {loading ? (
          <Card>
            <p className="text-sm text-on-surface-muted">Loading self-help resources...</p>
          </Card>
        ) : resources.length === 0 ? (
          <Card>
            <p className="text-sm text-on-surface-muted">
              No resources match this filter yet. Try clearing your search or switching to All.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {resources.map((item) => {
              const isSelected = selectedResource?.id === item.id;
              return (
                <article
                  key={item.id}
                  onClick={() => setSelectedResource(item)}
                  className={`bg-surface-card rounded-lg p-5 shadow-soft flex flex-col justify-between gap-4 cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-2 border-soft-teal'
                      : 'border border-outline-variant hover:border-soft-teal'
                  }`}
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-tint text-teal-deep text-[11px] font-bold">
                        {item.category === 'EXERCISE' ? (
                          <Wind className="w-3 h-3" />
                        ) : item.category === 'HELPLINE' ? (
                          <Phone className="w-3 h-3" />
                        ) : (
                          <BookOpen className="w-3 h-3" />
                        )}
                        {item.category}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleSave(item.id);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          item.isSaved
                            ? 'bg-teal-tint text-teal-deep'
                            : 'bg-surface-subtle text-on-surface-muted hover:text-teal-deep'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>{item.isSaved ? 'Saved' : 'Save'}</span>
                      </button>
                    </div>

                    <h2 className="font-bold text-base text-on-surface">{item.title}</h2>
                    <p className="text-xs text-on-surface-muted leading-relaxed">{item.summary}</p>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-on-surface-muted pt-2 border-t border-outline-variant">
                    <span>{item.helpfulCount} found helpful</span>
                    {item.phoneNumber && (
                      <span className="font-mono font-bold text-teal-deep">{item.phoneNumber}</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Detail View + Sri Lanka Helplines */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-7 flex flex-col gap-4">
            {selectedResource ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-teal-tint text-[#00201C] text-xs font-bold">
                    {selectedResource.category}
                  </span>
                  {selectedResource.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedResource.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-full bg-surface-subtle text-on-surface-muted text-[11px]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <h2 className="text-xl font-bold text-on-surface">{selectedResource.title}</h2>
                <p className="text-sm text-on-surface leading-relaxed whitespace-pre-line">
                  {selectedResource.content}
                </p>

                {selectedResource.externalUrl && (
                  <a
                    href={selectedResource.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-deep hover:underline self-start"
                  >
                    <span>Open external guide</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                <div className="pt-4 border-t border-outline-variant flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-bold text-on-surface">
                    Was this helpful? ({selectedResource.helpfulCount})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={selectedResource.markedHelpful}
                      onClick={() => handleMarkHelpful(selectedResource.id)}
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                        selectedResource.markedHelpful
                          ? 'bg-soft-teal text-[#00201C]'
                          : 'bg-teal-tint text-[#00201C] hover:bg-soft-teal'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>
                        {selectedResource.markedHelpful ? 'Marked Helpful' : 'Yes, thank you'}
                      </span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-on-surface-muted">
                Select any resource card above to read full guidance.
              </p>
            )}
          </Card>

          <aside className="lg:col-span-5 rounded-lg bg-lavender-tint/70 border border-warm-lavender/60 p-6 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Phone className="w-5 h-5 text-lavender-deep" />
              <h2 className="font-bold text-lg text-on-surface">Sri Lanka Helplines</h2>
            </div>
            <p className="text-xs text-on-surface-muted">
              Free, confidential support in Sinhala, Tamil, and English.
            </p>
            <div className="flex flex-col gap-2.5">
              {(helplines.length > 0
                ? helplines
                : [
                    {
                      id: 'h1',
                      title: 'Sri Lanka Sumithrayo',
                      summary: 'Confidential emotional support',
                      phoneNumber: '011 269 2909',
                    },
                    {
                      id: 'h2',
                      title: 'CCCline Helpline',
                      summary: '24/7 toll-free helpline',
                      phoneNumber: '1333',
                    },
                    {
                      id: 'h3',
                      title: 'National Mental Health Helpline',
                      summary: 'NIMH 24-hour support',
                      phoneNumber: '1926',
                    },
                  ]
              ).map((h) => (
                <div
                  key={h.id}
                  className="p-3.5 rounded-lg bg-surface-card border border-outline-variant flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-bold text-xs text-on-surface">{h.title}</p>
                    <p className="text-[11px] text-on-surface-muted">{h.summary}</p>
                  </div>
                  <span className="font-mono text-xs font-bold text-teal-deep shrink-0">
                    {h.phoneNumber || '24/7'}
                  </span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}
