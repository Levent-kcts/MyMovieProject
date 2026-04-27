import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import bcrypt from "bcryptjs"; 

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // 1. Kullanıcıyı e-posta ile bul
    const user = await prisma.user.findUnique({
      where: { email: email },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Bu e-posta adresi ile kayıtlı bir kullanıcı bulunamadı." },
        { status: 404 }
      );
    }

    // 2. Şifreyi kontrol et
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Şifre hatalı, lütfen tekrar deneyin." },
        { status: 401 }
      );
    }

    // 3. Başarılı
    return NextResponse.json(
      { 
        message: "Giriş başarılı!", 
        user: { id: user.id, email: user.email, name: user.name } // YENİ: name bilgisi de gönderiliyor
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Giriş hatası:", error);
    return NextResponse.json(
      { error: "Giriş yapılırken sunucu tarafında bir hata oluştu." },
      { status: 500 }
    );
  }
}