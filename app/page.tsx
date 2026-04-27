"use client";
import { useState, useEffect } from "react"; 
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();
  
  const [user, setUser] = useState<{ email: string; name?: string } | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isMovieModalOpen, setIsMovieModalOpen] = useState(false);
  const [movie, setMovie] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState(""); 

  const genres = [
    "Aksiyon", "Komedi", "Korku", "Romantik", "Bilim Kurgu", 
    "Dram", "Gerilim", "Animasyon", "Belgesel", "Suç", 
    "Gizem", "Aile", "Fantastik", "Tarih", "Savaş", 
    "Müzik", "Vahşi Batı", "Biyografi", "Spor", "Müzikal"
  ];

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const toggleGenre = (genre: string) => {
    if (selectedGenres.includes(genre)) {
      setSelectedGenres(selectedGenres.filter((g) => g !== genre));
    } else {
      setSelectedGenres([...selectedGenres, genre]);
    }
  };

  const handleFavoritesClick = () => {
    if (!user) {
      router.push("/kayit");
    } else {
      alert("Favorileriniz yakında burada listelenecek!");
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(""); 

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const data = await response.json();

      if (!response.ok) {
        setLoginError(data.error || "Giriş yapılamadı.");
      } else {
        const loggedInUser = { email: data.user.email, name: data.user.name };
        setUser(loggedInUser); 
        localStorage.setItem("user", JSON.stringify(loggedInUser));
        setIsLoginOpen(false); 
        setLoginEmail(""); 
        setLoginPassword("");
      }
    } catch (err) {
      setLoginError("Sunucuya bağlanılamadı.");
    }
  };

  const handleStartDiscovery = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/movies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ genres: selectedGenres, email: user?.email }),
      });

      const data = await response.json();

      if (response.ok) {
        setMovie(data);
        setIsMovieModalOpen(true);
      } else {
        alert(data.error || "Bir hata oluştu.");
      }
    } catch (err) {
      alert("Sunucuya bağlanılamadı.");
    } finally {
      setIsLoading(false);
    }
  };

  // AKILLI VE GERİ ALINABİLİR İZLENDİ FONKSİYONU
  const handleWatchedClick = async (movieId: any, movieTitle: any, posterPath: any) => {
    if (!user) {
      router.push("/kayit");
      return;
    }

    // Filmin o anki durumunu kontrol et
    const isCurrentlyWatched = movie.isWatched;

    try {
      // Eğer izlendiyse DELETE gönder, izlenmediyse POST gönder
      const response = await fetch("/api/movies/watched", {
        method: isCurrentlyWatched ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          movieId: String(movieId),
          title: movieTitle,
          posterPath: posterPath,
        }),
      });

      if (response.ok) {
        // İşlem başarılıysa ekranı anında güncelle (Tik yanar veya söner)
        setMovie({ ...movie, isWatched: !isCurrentlyWatched });
        
        // Not: Kullanıcının yanlışlıkla basma ihtimaline karşı otomatik kapatmayı kaldırdık. 
        // Kullanıcı kendi isteğiyle "BAŞKASINI BUL" tuşuna basacak.
      }
    } catch (err) {
      console.error("İşlem hatası:", err);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center relative overflow-hidden bg-[#0f172a]">
      
      {/* ÜST BUTONLAR */}
      <div className="absolute top-8 left-8 z-10">
        <Link href="/filmler">
          <button className="text-white text-base hover:text-[#f97316] transition-colors font-medium flex items-center gap-2 bg-[#1e293b]/50 px-4 py-2 rounded-xl border border-gray-700/50 hover:bg-[#1e293b]">
            🎬 Tüm Filmler
          </button>
        </Link>
      </div>
      
      <div className="absolute top-8 right-8 flex gap-4 z-10">
        {!user ? (
          <>
            <button 
              onClick={() => { setLoginError(""); setIsLoginOpen(true); }}
              className="text-white text-base hover:text-[#f97316] transition-colors font-medium"
            >
              Giriş Yap
            </button>
            <Link href="/kayit">
              <button className="bg-[#f97316] text-white px-6 py-2 rounded-md font-bold text-base hover:bg-orange-600 transition-all shadow-md">
                Kayıt Ol
              </button>
            </Link>
          </>
        ) : (
          <div className="flex items-center gap-4">
             <span className="text-gray-400 font-bold text-lg">
               Hoş Geldin, <span className="text-[#f97316]">@{user.name || user.email.split('@')[0]}</span>! 👋
             </span>
             <button 
               onClick={() => {
                 setUser(null);
                 localStorage.removeItem("user");
               }} 
               className="text-xs text-gray-500 hover:text-white underline"
             >
               Çıkış Yap
             </button>
          </div>
        )}
      </div>

      {/* MERKEZ */}
      <div className="text-center z-10 flex flex-col items-center mt-[-40px]">
        <h1 className="text-4xl md:text-6xl font-black mb-12 tracking-tight drop-shadow-lg text-white">
          Bugün Ne İzlesem?
        </h1>
        
        <div className="relative flex justify-center w-full max-w-lg">
          <button 
            onClick={handleStartDiscovery}
            disabled={isLoading}
            className={`bg-[#f97316] text-white text-3xl md:text-5xl font-black py-6 px-16 rounded-full shadow-[0_0_30px_rgba(249,115,22,0.4)] hover:shadow-[0_0_50px_rgba(249,115,22,0.6)] hover:scale-105 transition-all duration-300 active:scale-95 uppercase tracking-wide z-20 ${isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            {isLoading ? "ARANIYOR..." : "BAŞLA"}
          </button>

          <button onClick={handleFavoritesClick} className="absolute -bottom-14 left-0 md:-left-4 bg-[#1e293b] text-white px-6 py-3 rounded-xl text-base font-bold hover:bg-gray-700 transition-all shadow-xl border border-gray-600 z-10">
            ❤️ Favorilerim
          </button>

          <button onClick={() => setIsFilterOpen(true)} className="absolute -bottom-14 right-0 md:-right-4 bg-[#1e293b] text-white px-6 py-3 rounded-xl text-base font-bold hover:bg-gray-700 transition-all shadow-xl border border-gray-600 z-10">
            ⚙️ Filtrele
          </button>
        </div>
      </div>

      {/* MODAL: GİRİŞ YAP */}
      {isLoginOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-[100] p-4">
          <div className="bg-[#1e293b] p-10 rounded-3xl w-full max-w-md shadow-2xl border border-gray-700 relative">
            <button onClick={() => setIsLoginOpen(false)} className="absolute top-5 right-5 text-gray-400 hover:text-white text-2xl transition-colors">&times;</button>
            <h2 className="text-3xl font-black text-white mb-2">Hoş Geldin!</h2>
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-300 mb-2">E-posta</label>
                <input type="email" required value={loginEmail} onChange={(e) => { setLoginEmail(e.target.value); setLoginError(""); }} className="w-full bg-[#121212] border border-gray-600 text-white px-4 py-3 rounded-xl focus:border-[#f97316] outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-300 mb-2">Şifre</label>
                <input type="password" required value={loginPassword} onChange={(e) => { setLoginPassword(e.target.value); setLoginError(""); }} className="w-full bg-[#121212] border border-gray-600 text-white px-4 py-3 rounded-xl focus:border-[#f97316] outline-none transition-all" />
              </div>
              {loginError && <p className="text-red-500 text-sm font-bold text-center bg-red-500/10 py-2 rounded-lg">{loginError}</p>}
              <button type="submit" className="w-full bg-[#f97316] text-white py-4 rounded-xl font-black text-lg hover:bg-orange-600 transition-all shadow-lg">GİRİŞ YAP</button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FİLM SONUCU */}
      {isMovieModalOpen && movie && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-[200] p-4 animate-in fade-in duration-300">
          <div className="bg-[#1e293b] rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl border border-gray-700 flex flex-col md:flex-row relative">
            <button onClick={() => setIsMovieModalOpen(false)} className="absolute top-4 right-4 text-white bg-black/50 w-10 h-10 rounded-full flex items-center justify-center hover:bg-white hover:text-black z-10 transition-all">✕</button>
            
            <div className="w-full md:w-2/5 h-64 md:h-auto relative bg-gray-800">
              {movie.poster_path ? (
                <img src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`} alt={movie.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-500 italic">Afiş Bulunamadı</div>
              )}
            </div>

            <div className="p-8 md:p-12 flex flex-col justify-center w-full md:w-3/5">
              <div className="flex items-center gap-3 mb-4">
                <span className="bg-yellow-500 text-black px-3 py-1 rounded-lg font-black text-sm">⭐ {movie.vote_average.toFixed(1)}</span>
                <span className="text-gray-400 font-bold">{movie.release_date?.split('-')[0]}</span>
              </div>
              <h2 className="text-3xl md:text-5xl font-black text-white mb-6 leading-tight">{movie.title}</h2>
              <p className="text-gray-300 text-lg leading-relaxed mb-8 line-clamp-6">{movie.overview}</p>
              
              <div className="flex flex-col sm:flex-row gap-4 relative">
                <button onClick={handleStartDiscovery} className="flex-1 bg-[#f97316] text-white py-4 rounded-xl font-bold hover:bg-orange-600 transition-all">
                  BAŞKASINI BUL
                </button>
                <button onClick={() => alert("Yakında!")} className="flex-1 bg-white/10 text-white py-4 rounded-xl font-bold hover:bg-white/20 transition-all border border-white/10">
                  ❤️ FAVORİME EKLE
                </button>

                {/* GERİ ALINABİLİR AKILLI TİK BUTONU */}
                <button 
                  onClick={() => handleWatchedClick(movie.id, movie.title, movie.poster_path)}
                  className="absolute bottom-16 right-4 sm:bottom-4 sm:-right-1 z-20 group transition-all duration-300 hover:scale-110"
                  title={movie.isWatched ? "İşareti Kaldır" : "İzledim Olarak İşaretle"}
                >
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl border-2 ${
                    movie.isWatched 
                      ? "bg-[#22c55e] border-[#22c55e] scale-110 rotate-[360deg] group-hover:bg-red-500 group-hover:border-red-500" 
                      : "bg-[#0f172a] border-gray-700 group-hover:border-white/50"
                  }`}>
                    <span className={`font-black text-xl transition-colors ${
                      movie.isWatched 
                        ? "text-white group-hover:hidden" 
                        : "text-gray-600 group-hover:text-white"
                    }`}>
                      {movie.isWatched ? "✓✓" : "✓"} 
                    </span>
                    {/* Üzerine gelince iptal (X) işareti çıksın */}
                    {movie.isWatched && (
                      <span className="hidden group-hover:block font-black text-white text-xl transition-all">✕</span>
                    )}
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FİLTRELEME MODALI */}
      {isFilterOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-[100] p-4">
          <div className="bg-[#1e293b] p-8 rounded-3xl w-full max-w-md shadow-2xl border border-gray-700">
            <h2 className="text-2xl font-bold text-white mb-6">Film Türü</h2>
            <div className="flex flex-wrap gap-3 justify-center mb-8 max-h-60 overflow-y-auto">
              {genres.map((genre) => (
                <button
                  key={genre}
                  onClick={() => toggleGenre(genre)}
                  className={`px-4 py-2 rounded-full text-sm font-semibold transition-all border ${selectedGenres.includes(genre) ? "bg-[#f97316] border-[#f97316] text-white" : "bg-transparent border-gray-500 text-gray-300"}`}
                >
                  {genre}
                </button>
              ))}
            </div>
            <button onClick={() => setIsFilterOpen(false)} className="w-full bg-[#f97316] text-white py-3 rounded-xl font-bold hover:bg-orange-600">Uygula</button>
          </div>
        </div>
      )}
    </main>
  );
}