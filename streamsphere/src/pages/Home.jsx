import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Flame,
  Clapperboard,
  Globe,
  Sparkles,
  Tv,
  Users,
  Shield,
  ArrowRight,
  History,
  Film,
  Compass,
} from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { useAuth } from '../hooks/useAuth';
import { useHistoryContext } from '../context/HistoryContext';
import { computeGroundedExplanations } from '../utils/recommendationEngine';
import { buildActorDirectory } from '../data/actors';
import { fetchActorsDirectory, getPopularActors } from '../services/castService';
import { fetchPopularVerdicts, getPopularVerdictIds } from '../services/verdictService';
import { api, isLiveModeConfigured } from '../services/api';
import { normalizeMovieCatalog } from '../utils/movieNormalizer';
import { SAMPLE_VERDICTS } from '../data/sampleVerdicts';
import MovieHero from '../components/movies/MovieHero';
import MovieCarousel from '../components/movies/MovieCarousel';
import SeriesCard from '../components/series/SeriesCard';
import FeatureCard from '../components/common/FeatureCard';
import ActorCard from '../components/cast/ActorCard';
import TrailerPlayer from '../components/player/TrailerPlayer';
import { SkeletonHero, SkeletonCard } from '../components/common/Skeleton';

const INDIAN_SERIES_LANGS = new Set(['Hindi', 'Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Marathi', 'Bengali']);
const INTERNATIONAL_SERIES_LANGS = new Set(['English', 'Korean', 'German', 'Spanish', 'Japanese', 'French']);

export default function Home() {
  const navigate = useNavigate();
  const { movies, series, allContent, loading } = useMovies();
  const { isAuthenticated, preferences, likes, dislikes, hiddenIds } = useAuth();
  const { history, removeHistoryItem } = useHistoryContext();
  const liveMode = isLiveModeConfigured();

  const [trailerItem, setTrailerItem] = useState(null);
  const [liveActors, setLiveActors] = useState([]);
  const [liveVerdictCards, setLiveVerdictCards] = useState([]);
  const [liveRecommendations, setLiveRecommendations] = useState([]);
  const [liveWatchlistRecs, setLiveWatchlistRecs] = useState([]);

  useEffect(() => {
    if (!liveMode) return;
    let active = true;
    fetchActorsDirectory(allContent, 8)
      .then((list) => {
        if (active && Array.isArray(list)) setLiveActors(list);
      })
      .catch(() => {});

    fetchPopularVerdicts(6)
      .then((list) => {
        if (!active || !Array.isArray(list)) return;
        const cards = list.map((item) => ({
          item: {
            id: item.contentId,
            title: item.title,
            contentType: item.contentType || 'MOVIE',
            language: item.originalLanguage,
            releaseYear: item.releaseYear,
            rating: item.rating,
          },
          verdict: item.verdict || {
            storytelling: (item.genres || []).slice(0, 2).join(' · ') || 'Curated Cinema',
            pacing: item.rating ? `Rated ${item.rating}/10` : 'Spoiler-Free Ready',
            finalVerdict:
              item.overview ||
              `Explore spoiler-free pacing, tone, and viewing insights for ${item.title}.`,
          },
        }));
        setLiveVerdictCards(cards);
      })
      .catch(() => {});

    api
      .get('/recommendations', { params: { limit: 14 } })
      .then((res) => {
        const list = res.data?.data || res.data || [];
        if (active && Array.isArray(list)) setLiveRecommendations(normalizeMovieCatalog(list));
      })
      .catch(() => {});

    if (isAuthenticated) {
      api
        .get('/recommendations/watchlist', { params: { limit: 12 } })
        .then((res) => {
          const list = res.data?.data || res.data || [];
          if (active && Array.isArray(list)) setLiveWatchlistRecs(normalizeMovieCatalog(list));
        })
        .catch(() => {});
    } else {
      setLiveWatchlistRecs([]);
    }

    return () => {
      active = false;
    };
  }, [liveMode, isAuthenticated, allContent.length]);

  const heroSlides = useMemo(() => {
    const hasCleanBackdropAndSynopsis = (m) =>
      Boolean(m?.backdropUrl) &&
      m.backdropUrl !== m.posterUrl &&
      Boolean(m.description && m.description.trim().length >= 40);

    const richCandidates = [...movies]
      .filter(hasCleanBackdropAndSynopsis)
      .sort((a, b) => ((b.popularity || 0) + (b.rating || 0) * 6) - ((a.popularity || 0) + (a.rating || 0) * 6));

    if (richCandidates.length > 0) {
      // Diversify hero across Hindi, English, South Indian, World Cinema
      const picked = [];
      const seenLangs = new Set();
      for (const item of richCandidates) {
        if (picked.length >= 6) break;
        if (!seenLangs.has(item.language)) {
          picked.push(item);
          seenLangs.add(item.language);
        }
      }
      for (const item of richCandidates) {
        if (picked.length >= 6) break;
        if (!picked.some((p) => p.id === item.id)) picked.push(item);
      }
      return picked;
    }

    const withBackdrop = movies.filter((m) => Boolean(m.backdropUrl)).slice(0, 6);
    return withBackdrop.length ? withBackdrop : movies.slice(0, 5);
  }, [movies]);

  const actors = useMemo(() => buildActorDirectory(allContent), [allContent]);
  const popularActors = useMemo(
    () => (liveActors.length > 0 ? liveActors.slice(0, 6) : getPopularActors(actors).slice(0, 6)),
    [liveActors, actors]
  );

  const popularVerdictCards = useMemo(() => {
    if (liveVerdictCards.length > 0) return liveVerdictCards.slice(0, 6);
    return getPopularVerdictIds()
      .slice(0, 6)
      .map((id) => {
        const item = allContent.find((m) => String(m.id) === String(id));
        const verdict = SAMPLE_VERDICTS[id];
        return item && verdict ? { item, verdict } : null;
      })
      .filter(Boolean);
  }, [liveVerdictCards, allContent]);

  const sections = useMemo(() => {
    const mediaWeight = (m) => (m.videoUrl ? 3 : m.posterUrl ? 2 : m.trailerUrl ? 1 : 0);
    const byRichness = (a, b) =>
      mediaWeight(b) - mediaWeight(a) || (b.popularity || 0) - (a.popularity || 0);

    const continueWatching = history
      .map((h) => movies.find((m) => m.id === h.movieId))
      .filter(Boolean);

    const trendingMovies = [...movies].sort(byRichness).slice(0, 14);
    const hindiMovies = movies.filter((m) => m.language === 'Hindi').sort(byRichness);
    const regionalMovies = movies
      .filter((m) => ['Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Marathi', 'Bengali', 'Korean', 'Japanese'].includes(m.language))
      .sort(byRichness)
      .slice(0, 14);

    const popularSeries = [...series].sort(byRichness).slice(0, 12);
    const indianSeries = series.filter((s) => INDIAN_SERIES_LANGS.has(s.language)).slice(0, 12);
    const internationalSeries = series.filter((s) => INTERNATIONAL_SERIES_LANGS.has(s.language)).slice(0, 12);

    const grounded = computeGroundedExplanations(movies, {
      likes,
      dislikes,
      hiddenIds,
      history,
      preferredLanguages: preferences.preferredLanguages,
      preferredGenres: preferences.preferredGenres,
      preferredMoods: preferences.preferredMoods,
    }).map((r) => r.movie);

    const personalized = liveRecommendations.length > 0
      ? liveRecommendations
      : grounded.length
        ? grounded
        : [...movies].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 14);

    const hollywoodMovies = movies.filter((m) => m.language === 'English').sort(byRichness).slice(0, 14);
    const criticallyAcclaimed = movies
      .filter((m) => (m.rating || 0) >= 7.8)
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 14);
    const recentlyReleased = [...movies]
      .filter((m) => (m.releaseYear || 0) >= 2022)
      .sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0) || (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 14);

    return {
      continueWatching,
      trendingMovies,
      hindiMoviesCount: hindiMovies.length,
      hindiMovies: hindiMovies.slice(0, 14),
      hollywoodMovies,
      criticallyAcclaimed,
      recentlyReleased,
      regionalMovies,
      popularSeries,
      indianSeries,
      internationalSeries,
      personalized,
      isCuratedFallback: liveRecommendations.length === 0 && grounded.length === 0,
    };
  }, [movies, series, history, likes, dislikes, hiddenIds, preferences, liveRecommendations]);

  if (loading) {
    return (
      <div className="ss-container">
        <SkeletonHero />
        <div className="ss-section ss-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="ss-container">
      {/* 1. Cinematic Hero Banner */}
      <MovieHero slides={heroSlides} onWatchTrailer={setTrailerItem} />

      {sections.continueWatching.length > 0 && (
        <MovieCarousel
          title="Continue Watching"
          icon={History}
          variant="landscape"
          movies={sections.continueWatching}
          viewAllTo="/history"
          onWatchTrailer={setTrailerItem}
          onRemoveHistory={removeHistoryItem}
        />
      )}

      {/* 2. Trending Movies */}
      <MovieCarousel
        title="Trending Movies"
        icon={Flame}
        movies={sections.trendingMovies}
        viewAllTo="/movies?sort=popularity"
        onWatchTrailer={setTrailerItem}
      />

      {/* 3. Popular Web Series */}
      {sections.popularSeries.length > 0 && (
        <section className="ss-section">
          <div className="ss-section-header">
            <h2 className="ss-section-title">
              <Tv size={20} color="#06B6D4" />
              <span>Popular Web Series</span>
              <span className="ss-badge ss-badge-cyan">{series.length} Series</span>
            </h2>
            <Link to="/web-series" className="ss-btn ss-btn-sm ss-btn-ghost">
              View All Web Series <ArrowRight size={14} />
            </Link>
          </div>
          <div className="ss-row-scroll">
            {sections.popularSeries.map((item) => (
              <SeriesCard key={item.id} series={item} onWatchTrailer={setTrailerItem} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Popular Hindi Movies */}
      <MovieCarousel
        title="Popular Hindi Movies"
        icon={Clapperboard}
        movies={sections.hindiMovies}
        viewAllTo="/movies?language=Hindi"
        onWatchTrailer={setTrailerItem}
        badge={`${sections.hindiMoviesCount} Hindi`}
      />

      {/* 5. Popular Indian Web Series */}
      {sections.indianSeries.length > 0 && (
        <section className="ss-section">
          <div className="ss-section-header">
            <h2 className="ss-section-title">
              <Tv size={20} color="#7C3AED" />
              <span>Popular Indian Web Series</span>
            </h2>
            <Link to="/web-series?language=Hindi" className="ss-btn ss-btn-sm ss-btn-ghost">
              Explore Indian Series <ArrowRight size={14} />
            </Link>
          </div>
          <div className="ss-row-scroll">
            {sections.indianSeries.map((item) => (
              <SeriesCard key={item.id} series={item} onWatchTrailer={setTrailerItem} />
            ))}
          </div>
        </section>
      )}

      {/* 6. Regional Cinema */}
      <MovieCarousel
        title="Regional Cinema"
        icon={Globe}
        movies={sections.regionalMovies}
        viewAllTo="/movies?language=Malayalam"
        onWatchTrailer={setTrailerItem}
      />

      {/* 7. International Web Series */}
      {sections.internationalSeries.length > 0 && (
        <section className="ss-section">
          <div className="ss-section-header">
            <h2 className="ss-section-title">
              <Globe size={20} color="#06B6D4" />
              <span>International Web Series</span>
            </h2>
            <Link to="/web-series" className="ss-btn ss-btn-sm ss-btn-ghost">
              View All <ArrowRight size={14} />
            </Link>
          </div>
          <div className="ss-row-scroll">
            {sections.internationalSeries.map((item) => (
              <SeriesCard key={item.id} series={item} onWatchTrailer={setTrailerItem} />
            ))}
          </div>
        </section>
      )}

      {/* 8. StreamSphere Intelligence Hub */}
      <section className="ss-section">
        <div className="ss-section-header">
          <h2 className="ss-section-title">
            <Sparkles size={20} color="#7C3AED" /> Discover StreamSphere Intelligence
          </h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link to="/movies" className="ss-btn ss-btn-sm ss-btn-secondary">
              <Film size={14} /> View All Movies
            </Link>
            <Link to="/web-series" className="ss-btn ss-btn-sm ss-btn-ghost">
              <Tv size={14} /> View All Web Series
            </Link>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 16,
          }}
        >
          <FeatureCard
            icon={Sparkles}
            title="Sphere AI"
            description="Discover movies and web series using natural-language queries in English, Hindi, or Hinglish."
            to="/sphere-ai"
            cta="Ask Sphere AI"
            accent="#7C3AED"
          />
          <FeatureCard
            icon={Users}
            title="Sphere Cast"
            description="Search your favorite actor and explore all their movies and web series in one place."
            to="/sphere-cast"
            cta="Search Actors"
            accent="#8B5CF6"
          />
          <FeatureCard
            icon={Shield}
            title="Sphere Verdict"
            description="Understand movies and series through spoiler-free insights on pacing, tone, and suitability."
            to="/sphere-verdict"
            cta="Read Verdicts"
            accent="#22C55E"
          />
          <FeatureCard
            icon={Compass}
            title="Sphere Connect"
            description="Locate verified legal OTT platforms and open-cinema streams for movies and web series."
            to="/sphere-connect"
            cta="Where to Watch"
            accent="#06B6D4"
          />
        </div>
      </section>

      {/* 9. Popular Actors Showcase */}
      {popularActors.length > 0 && (
        <section className="ss-section">
          <div className="ss-section-header">
            <h2 className="ss-section-title">
              <Users size={20} color="#7C3AED" /> Popular Stars on Sphere Cast
            </h2>
            <Link to="/sphere-cast" className="ss-btn ss-btn-sm ss-btn-ghost">
              Search All Actors <ArrowRight size={14} />
            </Link>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 14,
            }}
          >
            {popularActors.map((actor) => (
              <ActorCard
                key={actor.id ?? actor.slug ?? actor.name}
                actor={actor}
                onSelect={(a) => {
                  navigate(`/sphere-cast/actor/${a.numericId ?? a.slug ?? a.id}`);
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* 10. Popular Verdicts */}
      {popularVerdictCards.length > 0 && (
        <section className="ss-section">
          <div className="ss-section-header">
            <h2 className="ss-section-title">
              <Shield size={20} color="#22C55E" /> Spoiler-Free Verdicts
            </h2>
            <Link to="/sphere-verdict" className="ss-btn ss-btn-sm ss-btn-ghost">
              All Verdicts <ArrowRight size={14} />
            </Link>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 14,
            }}
          >
            {popularVerdictCards.map(({ item, verdict }) => (
              <Link
                key={item.id}
                to={`/sphere-verdict/${item.id}`}
                className="ss-panel"
                style={{ padding: 16, display: 'grid', gap: 8 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span className="ss-badge ss-badge-success">Spoiler-Free</span>
                    <span className="ss-badge ss-badge-purple">
                      {item.contentType === 'SERIES' ? 'Series' : 'Movie'}
                    </span>
                  </div>
                  <small style={{ color: 'var(--text-muted)' }}>{item.language}</small>
                </div>
                <strong style={{ fontSize: '1.02rem' }}>{item.title}</strong>
                <small style={{ color: 'var(--cyan-bright)' }}>
                  {verdict.storytelling} · {verdict.pacing}
                </small>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                  {verdict.finalVerdict}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 11. Personalized Recommendations & Watchlist Picks */}
      {liveWatchlistRecs.length > 0 && (
        <MovieCarousel
          title="Based on Your Watchlist"
          icon={Sparkles}
          movies={liveWatchlistRecs}
          viewAllTo="/watchlist"
          onWatchTrailer={setTrailerItem}
        />
      )}

      {sections.hollywoodMovies.length > 0 && (
        <MovieCarousel
          title="Hollywood & English Cinema"
          icon={Globe}
          movies={sections.hollywoodMovies}
          viewAllTo="/movies?language=English"
          onWatchTrailer={setTrailerItem}
        />
      )}

      {sections.criticallyAcclaimed.length > 0 && (
        <MovieCarousel
          title="Critically Acclaimed"
          icon={Sparkles}
          movies={sections.criticallyAcclaimed}
          viewAllTo="/movies?sort=rating"
          onWatchTrailer={setTrailerItem}
        />
      )}

      {sections.recentlyReleased.length > 0 && (
        <MovieCarousel
          title="Recently Released"
          icon={Flame}
          movies={sections.recentlyReleased}
          viewAllTo="/movies?sort=latest"
          onWatchTrailer={setTrailerItem}
        />
      )}

      <MovieCarousel
        title="Personalized Recommendations"
        icon={Sparkles}
        movies={sections.personalized}
        viewAllTo="/sphere-ai"
        onWatchTrailer={setTrailerItem}
        badge={sections.isCuratedFallback ? 'Top Picks' : 'Grounded Match'}
      />

      <TrailerPlayer movie={trailerItem} onClose={() => setTrailerItem(null)} />
    </div>
  );
}
