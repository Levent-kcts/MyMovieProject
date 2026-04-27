import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, name } = body; // YENİ: name eklendi

    // 1. Kural: Bu e-posta daha önce kayıt olmuş mu?
    const existingUser = await prisma.user.findUnique({
      where: { email: email }
    });

    if (existingUser) {
      return NextResponse.json({ error: "Bu e-posta adresi zaten kullanımda." }, { status: 400 });
    }

    // 2. Kural: Şifreyi veritabanına açıkça yazmak yerine karıştır (Hash)
    const hashedPassword = await bcrypt.hash(password, 10);

    // 3. Kural: Yeni kullanıcıyı veritabanına kaydet
    const newUser = await prisma.user.create({
      data: {
        email: email,
        name: name, // YENİ: Veritabanına name kaydediliyor
        password: hashedPassword,
      }
    });

    return NextResponse.json({ message: "Kayıt başarıyla oluşturuldu!" }, { status: 201 });
    
  } catch (error) {
    console.error("Kayıt hatası:", error);
    return NextResponse.json({ error: "Sunucu tarafında bir hata oluştu." }, { status: 500 });
  }
}