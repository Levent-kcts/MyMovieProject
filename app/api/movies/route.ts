import { NextResponse } from "next/server";
import prisma from "../../../lib/prisma"; 

const genreMap: Record<string, string> = {
  "Aksiyon": "28", "Komedi": "35", "Korku": "27", "Romantik": "10749",
  "Bilim Kurgu": "878", "Dram": "18", "Gerilim": "53", "Animasyon": "16",
  "Belgesel": "99", "Suç": "80", "Gizem": "9648", "Aile": "10751",
  "Fantastik": "14", "Tarih": "36", "Savaş": "10752", "Müzik": "10402",
  "Vahşi Batı": "37"
};

export async function POST(request: Request) {
  try {
    const { genres, email } = await request.json(); 
    
    let baseUrl = `https://api.themoviedb.org/3/discover/movie?language=tr-TR&sort_by=popularity.desc&include_adult=false`;

    if (genres && genres.length > 0) {
      const genreIds = genres.map((g: string) => genreMap[g]).filter(Boolean).join(',');
      if (genreIds) {
        baseUrl += `&with_genres=${genreIds}`;
      }
    }

    const headers = {
      accept: 'application/json',
      Authorization: `Bearer ${process.env.TMDB_API_KEY}`
    };

    // 1. Toplam sayfa sayısını öğren
    const initialResponse = await fetch(`${baseUrl}&page=1`, { method: 'GET', headers });
    const initialData = await initialResponse.json();

    if (!initialData.results || initialData.results.length === 0) {
      return NextResponse.json({ error: "Bu kriterlere uygun film bulunamadı." }, { status: 404 });
    }

    // 2. İlk 50 sayfa arasından rastgele bir sayfa seç (Havuz = 1000 Film)
    const totalPages = initialData.total_pages || 1;
    const maxPage = Math.min(totalPages, 50); 
    const randomPage = Math.floor(Math.random() * maxPage) + 1;

    // 3. Seçilen sayfadaki filmleri çek
    const finalResponse = await fetch(`${baseUrl}&page=${randomPage}`, { method: 'GET', headers });
    const finalData = await finalResponse.json();

    // Güvenlik kontrolü
    if (!finalData.results) {
      return NextResponse.json({ error: "TMDB'den filmler çekilemedi." }, { status: 500 });
    }

    let unfilteredMovies = finalData.results;
    let availableMovies = unfilteredMovies;
    let watchedMovieIds = new Set();

    // 4. İzlenenleri Eleme İşlemi
    if (email) {
      const watched = await prisma.watchedFilm.findMany({
        where: { userEmail: email },
        select: { movieId: true },
      });
      
      // TypeScript (Implicit 'any') hatasının çözüldüğü satır
      watchedMovieIds = new Set(watched.map((w: { movieId: string }) => w.movieId));
      
      availableMovies = unfilteredMovies.filter((movie: any) => !watchedMovieIds.has(String(movie.id)));
    }

    // Eğer rastgele gelen 20 filmin hepsini izlemişse, 1. sayfadaki izlemediklerine bak
    if (availableMovies.length === 0) {
       availableMovies = initialData.results.filter((movie: any) => !watchedMovieIds.has(String(movie.id)));
       if (availableMovies.length === 0) {
          return NextResponse.json({ error: "Bu türdeki popüler filmlerin hepsini izlemişsiniz!" }, { status: 404 });
       }
    }

    // Kalanlardan rastgele seç
    const randomIndex = Math.floor(Math.random() * availableMovies.length);
    const selectedMovie = availableMovies[randomIndex];

    return NextResponse.json(selectedMovie, { status: 200 });

  } catch (error: any) {
    // YENİ: Hata durumunda spesifik sebebi ekrana yazdıracak
    console.error("Detaylı Sunucu Hatası:", error);
    return NextResponse.json({ error: `Sistem Hatası: ${error.message}` }, { status: 500 });
  }
}