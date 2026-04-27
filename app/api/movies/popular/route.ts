import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    // YENİ: Gelen istekten (URL'den) sayfa numarasını al, yoksa 1. sayfayı ver
    const { searchParams } = new URL(request.url);
    const page = searchParams.get("page") || "1";

    // YENİ: TMDB URL'sinin sonuna dinamik sayfa numarasını ekledik
    const url = `https://api.themoviedb.org/3/movie/popular?language=tr-TR&page=${page}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        accept: 'application/json',
        Authorization: `Bearer ${process.env.TMDB_API_KEY}`
      }
    });

    const data = await response.json();

    // YENİ: Sadece data.results değil, tüm datayı (içinde toplam sayfa sayısı da var) gönderiyoruz
    return NextResponse.json(data, { status: 200 });

  } catch (error) {
    console.error("TMDB Bağlantı Hatası:", error);
    return NextResponse.json({ error: "Filmler getirilirken sunucuda hata oluştu." }, { status: 500 });
  }
}