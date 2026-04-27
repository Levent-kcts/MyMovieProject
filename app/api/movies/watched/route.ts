import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";

// YENİ: Kullanıcının izlediği filmleri getiren GET komutu (HAFIZA İÇİN)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email");

    if (!email) return NextResponse.json([], { status: 400 });

    const watched = await prisma.watchedFilm.findMany({
      where: { userEmail: email },
      select: { movieId: true }
    });

    const watchedIds = watched.map(w => w.movieId);
    return NextResponse.json(watchedIds, { status: 200 });
  } catch (error) {
    console.error("GET Hatası:", error);
    return NextResponse.json([], { status: 500 });
  }
}
// FİLMİ "İZLENDİ" OLARAK EKLEME (POST)
export async function POST(request: Request) {
  try {
    const { email, movieId, title, posterPath } = await request.json();

    // Kullanıcı giriş yapmamışsa engelle
    if (!email) {
      return NextResponse.json({ error: "İzlendi olarak işaretlemek için giriş yapmalısınız." }, { status: 401 });
    }

    // Filmi veritabanındaki "WatchedFilm" tablosuna kaydet
    const watchedFilm = await prisma.watchedFilm.create({
      data: {
        userEmail: email,
        movieId: String(movieId),
        title: title,
        posterPath: posterPath,
      }
    });

    return NextResponse.json({ message: "Film başarıyla izlendi olarak işaretlendi!" }, { status: 200 });

  // Sadece POST fonksiyonunun içindeki catch kısmını değiştiriyoruz:
  } catch (error: any) {
    if (error.code === 'P2002') {
      // SİHİRLİ DOKUNUŞ: Film zaten varsa 400 Hata vermek yerine 200 Başarılı veriyoruz!
      // Çünkü kullanıcının amacı zaten o filmin izlendi olması.
      return NextResponse.json({ message: "Bu film zaten ekliydi, sorun yok!" }, { status: 200 });
    }
    console.error("İzlendi İşaretleme Hatası:", error);
    return NextResponse.json({ error: "Sunucu tarafında bir hata oluştu." }, { status: 500 });
  }
}

// FİLMİN "İZLENDİ" İŞARETİNİ KALDIRMA (DELETE)
export async function DELETE(request: Request) {
  try {
    const { email, movieId } = await request.json();

    if (!email || !movieId) {
      return NextResponse.json({ error: "Eksik veri gönderildi." }, { status: 400 });
    }

    // Kullanıcının o filme ait izlendi kaydını veritabanından sil
    await prisma.watchedFilm.deleteMany({
      where: { 
        userEmail: email, 
        movieId: String(movieId) 
      }
    });

    return NextResponse.json({ message: "İzlendi işareti başarıyla kaldırıldı." }, { status: 200 });
  } catch (error: any) {
    console.error("Silme hatası:", error);
    return NextResponse.json({ error: "İptal işlemi başarısız oldu." }, { status: 500 });
  }
}