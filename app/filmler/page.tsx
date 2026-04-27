"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Filmler() {
  const router = useRouter();
  const [movies, setMovies] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<{ email: string; name?: string } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState<any>(null);

  // Kullanıcıyı hafızadan al
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  // PERFORMANS: useCallback ile gereksiz yeniden oluşturmaları (re-render) engelledik
  // PERFORMANS: useCallback ile gereksiz yeniden oluşturmaları (re-render) engelledik
  // PERFORMANS: useCallback ile gereksiz yeniden oluşturmaları (re-render) engelledik
  const fetchMovies = useCallback(async () => {
    setIsLoading(true);

    // 1. Tarayıcı hatası almamak için güvenli hafıza okuması (Çok Kritik!)
    let currentUser = user;
    if (!currentUser && typeof window !== "undefined") {
      const stored = localStorage.getItem("user");
      if (stored) currentUser = JSON.parse(stored);
    }

    try {
      // 2. Önce tmdb'den filmleri normal bir şekilde çek
      const response = await fetch(`/api/movies/popular?page=${currentPage}`);
      const data = await response.json();
      let currentMovies = data.results || (Array.isArray(data) ? data : []);

      // 3. İzlenenleri, ZATEN ÇALIŞTIĞINDAN EMİN OLDUĞUMUZ adresten çek ve eşleştir!
      if (currentUser?.email && currentMovies.length > 0) {
        const watchedRes = await fetch(`/api/movies/watched?email=${currentUser.email}`);

        if (watchedRes.ok) {
          const watchedIds = await watchedRes.json();
          const watchedSet = new Set(watchedIds.map(String));

          // Hangi filmlerin id'si bu listede varsa onları "İzlendi" yap
          currentMovies = currentMovies.map((m: any) => ({
            ...m,
            isWatched: watchedSet.has(String(m.id))
          }));
        }
      }

      setMovies(currentMovies);
      setTotalPages(data.total_pages > 500 ? 500 : data.total_pages || 1);

    } catch (error) {
      console.error("Film çekme hatası:", error);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, user?.email]);

  useEffect(() => {
    fetchMovies();
  }, [fetchMovies]);

  // Canlı Arama Mantığı
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setIsSearching(true);
      try {
        const response = await fetch(`/api/movies/search?q=${searchQuery}`);
        const data = await response.json();
        if (data.results) {
          setSearchResults(data.results.slice(0, 5));
          setShowDropdown(true);
        }
      } catch (error) {
        console.error("Arama hatası:", error);
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  // AKILLI, İYİMSER (OPTIMISTIC) VE KORUMALI İZLENDİ TİKİ
  const handleWatchedClick = async (e: React.MouseEvent, movie: any) => {
    e.stopPropagation(); 

    if (!user) {
      router.push("/kayit");
      return;
    }

    // 1. O anki durumu hafızaya alıyoruz
    const isCurrentlyWatched = !!movie.isWatched; 

    // 2. ANINDA TEPKİ: Sunucuyu hiç beklemeden arayüzü anında değiştir (Işık hızı hissi)
    setMovies(prev => prev.map(m => m.id === movie.id ? { ...m, isWatched: !isCurrentlyWatched } : m));
    
    // Modal açıksa onu da anında güncelle
    if (selectedMovie && selectedMovie.id === movie.id) {
      setSelectedMovie({ ...selectedMovie, isWatched: !isCurrentlyWatched });
    }

    try {
      // 3. ARKA PLAN: Şimdi sunucuya (veritabanına) gizlice haberi gönderiyoruz
      const response = await fetch("/api/movies/watched", {
        method: isCurrentlyWatched ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          movieId: String(movie.id),
          // KORUMA: Eğer 'title' boş gelirse 'name' kullan, o da yoksa "İsimsiz Yapım" de
          title: movie.title || movie.name || "İsimsiz Yapım", 
          posterPath: movie.poster_path,
        }),
      });

      // Eğer sunucudan HATA gelirse
      if (!response.ok) {
        // ASIL HATAYI YAKALA: Artık "sunucu reddetti" demek yerine asıl sebebi söyleyecek
        const errorData = await response.json();
        throw new Error(errorData.error || "Bilinmeyen bir sunucu hatası.");
      }
      
    } catch (err: any) {
      console.error("İşlem hatası, değişiklik geri alınıyor:", err.message);
      
      // SADECE HATA OLURSA EKRANA ÇIKACAK:
      alert(`İşlem Başarısız: ${err.message}`); 

      // 4. GERİ ALMA (ROLLBACK): Eğer hata olduysa, işlemi çaktırmadan eski haline çevir
      setMovies(prev => prev.map(m => m.id === movie.id ? { ...m, isWatched: isCurrentlyWatched } : m));
      if (selectedMovie && selectedMovie.id === movie.id) {
        setSelectedMovie({ ...selectedMovie, isWatched: isCurrentlyWatched });
      }
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getPaginationButtons = () => {
    const pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  return (
    <main className="min-h-screen bg-[#0f172a] p-8 md:p-16 relative">
      
      <div className="flex flex-col md:flex-row justify-between items-center mb-12 gap-6 z-20 relative">
        <h1 className="text-4xl font-black text-white tracking-tight shrink-0 italic">POPÜLER FİLMLER</h1>
        
        <div className="relative w-full max-w-md z-30">
          <input 
            type="text" 
            placeholder="Film, dizi, aktör ara..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
            className="w-full bg-[#1e293b] border border-gray-700 text-white px-6 py-3 rounded-full focus:outline-none focus:border-[#f97316] transition-all shadow-lg"
          />
          {isSearching && <div className="absolute right-4 top-3 text-gray-400">⏳</div>}

          {showDropdown && (
            <div className="absolute top-full mt-2 w-full bg-[#1e293b] border border-gray-700 rounded-xl overflow-hidden shadow-2xl z-50">
              {searchResults.length === 0 && !isSearching ? (
                <div className="p-4 text-gray-400 text-center text-sm">Sonuç bulunamadı.</div>
              ) : (
                searchResults.map((res) => (
                  <div key={res.id} onClick={() => { setSelectedMovie(res); setShowDropdown(false); setSearchQuery(""); }} className="flex items-center gap-3 p-3 hover:bg-gray-800 cursor-pointer border-b border-gray-700/50 last:border-0 transition-colors">
                    {res.poster_path ? (
                      <img 
                        src={`https://image.tmdb.org/t/p/w92${res.poster_path}`} 
                        className="w-10 h-14 object-cover rounded-md" 
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-10 h-14 bg-gray-700 rounded-md flex items-center justify-center text-[10px] text-gray-400">Afiş Yok</div>
                    )}
                    <div className="flex flex-col">
                      <span className="text-white font-bold text-sm line-clamp-1">{res.title}</span>
                      <span className="text-gray-400 text-xs">{res.release_date?.split('-')[0]} • ⭐ {res.vote_average?.toFixed(1)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <Link href="/" className="text-gray-400 hover:text-[#f97316] font-bold transition-colors shrink-0">
          ← Ana Sayfaya Dön
        </Link>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="text-[#f97316] font-black text-2xl animate-pulse">Filmler Yükleniyor...</div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6 z-10 relative">
            {movies.map((movie) => (
              <div key={movie.id} onClick={() => setSelectedMovie(movie)} className="bg-[#1e293b] rounded-2xl overflow-hidden hover:scale-105 transition-all duration-300 shadow-lg border border-gray-800 flex flex-col cursor-pointer relative group">
                
                {/* AKILLI TİK (GERİ ALINABİLİR & HOVER UX) */}
                <button 
                  onClick={(e) => handleWatchedClick(e, movie)}
                  className="absolute bottom-4 right-4 z-20 group/btn transition-all duration-300 hover:scale-110 md:opacity-0 group-hover:opacity-100"
                  title={movie.isWatched ? "İşareti Kaldır" : "İzledim Olarak İşaretle"}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-2xl border-2 ${
                    movie.isWatched 
                      ? "bg-[#22c55e] border-[#22c55e] scale-110 opacity-100 rotate-[360deg] group-hover/btn:bg-red-500 group-hover/btn:border-red-500" 
                      : "bg-[#0f172a] border-gray-700 hover:bg-gray-800 hover:border-white/50"
                  }`}>
                    <span className={`font-black text-xl transition-colors ${
                      movie.isWatched ? "text-white group-hover/btn:hidden" : "text-gray-600 group-hover/btn:text-white"
                    }`}>
                      {movie.isWatched ? "✓✓" : "✓"} 
                    </span>
                    {movie.isWatched && (
                      <span className="hidden group-hover/btn:block font-black text-white text-lg transition-all">✕</span>
                    )}
                  </div>
                </button>

                <div className="relative aspect-[2/3] bg-gray-900">
                  {movie.poster_path ? (
                    <img 
                      src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`} 
                      className={`w-full h-full object-cover transition-opacity duration-500 ${movie.isWatched ? "opacity-40" : "opacity-100"}`} 
                      loading="lazy" 
                      decoding="async" 
                      alt={movie.title}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-500 text-sm">Afiş Yok</div>
                  )}
                  {movie.isWatched && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none transition-all">
                       <span className="bg-[#22c55e] text-white px-3 py-1 rounded-full text-xs font-black shadow-lg">İZLENDİ</span>
                    </div>
                  )}
                  <div className="absolute top-3 right-3 bg-yellow-500 text-black text-xs font-black px-2 py-1 rounded-md shadow-md">
                    ⭐ {movie.vote_average?.toFixed(1)}
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <h3 className="text-white font-bold text-lg leading-tight mb-2 line-clamp-2" title={movie.title}>{movie.title}</h3>
                  <p className="text-gray-400 text-sm font-medium">{movie.release_date?.split('-')[0]}</p>
                </div>
              </div>
            ))}
          </div>

          {/* SAYFALAMA */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center mt-16 gap-2 flex-wrap z-10 relative">
              <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="px-4 py-2 rounded-lg font-bold bg-[#1e293b] text-white hover:bg-gray-700 disabled:opacity-50 transition-colors">Önceki</button>
              {getPaginationButtons().map((page, index) => (
                <button
                  key={index}
                  onClick={() => typeof page === 'number' && handlePageChange(page)}
                  disabled={page === '...'}
                  className={`px-4 py-2 rounded-lg font-bold transition-colors ${page === currentPage ? "bg-[#f97316] text-white shadow-[0_0_15px_rgba(249,115,22,0.4)]" : page === '...' ? "bg-transparent text-gray-500 cursor-default" : "bg-[#1e293b] text-gray-300 hover:bg-gray-700 hover:text-white"}`}
                >
                  {page}
                </button>
              ))}
              <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="px-4 py-2 rounded-lg font-bold bg-[#1e293b] text-white hover:bg-gray-700 disabled:opacity-50 transition-colors">Sonraki</button>
            </div>
          )}
        </>
      )}

      {/* DETAY MODALI */}
      {selectedMovie && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-[200] p-4 animate-in fade-in duration-300">
          <div className="bg-[#1e293b] rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl border border-gray-700 flex flex-col md:flex-row relative">
            <button onClick={() => setSelectedMovie(null)} className="absolute top-4 right-4 text-white bg-black/50 w-10 h-10 rounded-full flex items-center justify-center hover:bg-white hover:text-black z-10 transition-all">✕</button>
            <div className="w-full md:w-2/5 h-64 md:h-auto relative bg-gray-800">
              {selectedMovie.poster_path ? (
                <img 
                  src={`https://image.tmdb.org/t/p/w500${selectedMovie.poster_path}`} 
                  className="w-full h-full object-cover" 
                  alt={selectedMovie.title}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500 italic">Afiş Bulunamadı</div>
              )}
            </div>
            <div className="p-8 md:p-12 flex flex-col justify-center w-full md:w-3/5">
              <div className="flex items-center gap-3 mb-4">
                <span className="bg-yellow-500 text-black px-3 py-1 rounded-lg font-black text-sm">⭐ {selectedMovie.vote_average?.toFixed(1)}</span>
                <span className="text-gray-400 font-bold">{selectedMovie.release_date?.split('-')[0]}</span>
              </div>
              <h2 className="text-3xl md:text-5xl font-black text-white mb-6 leading-tight">{selectedMovie.title}</h2>
              <p className="text-gray-300 text-lg leading-relaxed mb-8 line-clamp-6">{selectedMovie.overview || "Bu film için henüz bir açıklama eklenmemiş."}</p>
              
              <div className="flex flex-col sm:flex-row gap-4 relative">
                
                {/* MODAL İÇİ AKILLI BUTON (Geri alınabilir & Kırmızı Hover UX) */}
                <button 
                  onClick={(e) => handleWatchedClick(e, selectedMovie)}
                  className={`flex-1 py-4 rounded-xl font-bold transition-all border group/modalbtn ${
                    selectedMovie.isWatched 
                      ? "bg-[#22c55e] text-white border-[#22c55e] hover:bg-red-500 hover:border-red-500" 
                      : "bg-[#f97316] text-white border-[#f97316] hover:bg-orange-600"
                  }`}
                >
                  <span className="block group-hover/modalbtn:hidden">
                    {selectedMovie.isWatched ? "✓✓ İZLENDİ" : "✓ İZLEDİM OLARAK İŞARETLE"}
                  </span>
                  <span className="hidden group-hover/modalbtn:block">
                    {selectedMovie.isWatched ? "✕ İŞARETİ KALDIR" : "✓ İZLEDİM OLARAK İŞARETLE"}
                  </span>
                </button>

                <button onClick={() => alert("Favorilere eklendi (Yakında!)")} className="flex-1 bg-white/10 text-white py-4 rounded-xl font-bold hover:bg-white/20 transition-all border border-white/10">
                  ❤️ FAVORİME EKLE
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDropdown && <div className="fixed inset-0 z-20" onClick={() => setShowDropdown(false)}></div>}
    </main>
  );
}