import { NextResponse } from "next/server";
import prisma from "@/lib/prisma"; // Prisma bağlantı yoluna göre düzenle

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
    let url = `https://api.themoviedb.org/3/discover/movie?language=tr-TR&sort_by=popularity.desc&page=1&include_adult=false`;

    if (genres && genres.length > 0) {
      const genreIds = genres.map((g: string) => genreMap[g]).filter(Boolean).join(',');
      if (genreIds) url += `&with_genres=${genreIds}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        accept: 'application/json',
        Authorization: `Bearer ${process.env.TMDB_API_KEY}`
      }
    });

    const data = await response.json();
    let movies = data.results;

    // İzlenenleri ele
    if (email && movies.length > 0) {
      const watched = await prisma.watchedFilm.findMany({
        where: { userEmail: email },
        select: { movieId: true }
      });
      
      // TypeScript hatasının çözüldüğü satır
      const watchedIds = new Set(watched.map((w: { movieId: string }) => w.movieId));
      
      movies = movies.filter((m: any) => !watchedIds.has(String(m.id)));
    }

    if (movies.length === 0) {
      return NextResponse.json({ error: "Önerilecek yeni film kalmadı!" }, { status: 404 });
    }

    const selectedMovie = movies[Math.floor(Math.random() * movies.length)];
    return NextResponse.json(selectedMovie, { status: 200 });

  } catch (error) {
    return NextResponse.json({ error: "Hata oluştu." }, { status: 500 });
  }
}