"use client";
import { useState } from "react";
import Link from "next/link";

export default function RegisterPage() {
  const [name, setName] = useState(""); // YENİ: Nick hafızası
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  // Şifre Güvenlik Algoritması
  const validatePassword = (pass: string) => {
    if (pass.length < 8) {
      return "Şifre en az 8 karakter olmalıdır.";
    }

    // Art arda gelen harf veya rakam kontrolü (örn: 123, abc)
    for (let i = 0; i < pass.length - 2; i++) {
      const char1 = pass.charCodeAt(i);
      const char2 = pass.charCodeAt(i + 1);
      const char3 = pass.charCodeAt(i + 2);

      if (
        (char1 + 1 === char2 && char2 + 1 === char3) || 
        (char1 - 1 === char2 && char2 - 1 === char3)
      ) {
        return "Şifre art arda gelen rakam veya harfler (123, abc vb.) içeremez.";
      }
    }
    return ""; 
  };

  // API'ye (Veritabanına) Bağlanan Gönderme İşlemi
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Şifrelerin eşleşip eşleşmediğinin kontrolü
    if (password !== confirmPassword) {
      setError("Şifreler birbiriyle eşleşmiyor. Lütfen kontrol edin.");
      return;
    }

    // Şifre güvenlik kuralları kontrolü
    const errorMessage = validatePassword(password);
    if (errorMessage) {
      setError(errorMessage);
      return;
    }

    setError(""); // Hataları temizle, yüklemeye başla

    // Gerçek Kayıt İşlemi
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }), // YENİ: name de gönderiliyor
      });

      const data = await response.json();

      if (!response.ok) {
        // Eğer veritabanından hata gelirse (Örn: E-posta zaten kayıtlı)
        setError(data.error);
      } else {
        // YENİ VE SİHİRLİ KOD: Kullanıcıyı tarayıcının hafızasına kazı!
        localStorage.setItem("user", JSON.stringify({ email: email, name: name }));
        
        // Kayıt başarılıysa
        alert("Harika! Hesabın başarıyla oluşturuldu. Ana sayfaya yönlendiriliyorsunuz.");
        window.location.href = "/"; // Kullanıcıyı ana sayfaya gönder
      }
    } catch (err) {
      setError("Bağlantı hatası oluştu, lütfen tekrar deneyin.");
    }
  };

  return (
    <main className="flex min-h-screen bg-[#121212]">
      
      {/* Sol Taraf: Kayıt Formu */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-8 sm:px-16 md:px-24 xl:px-32 relative z-10 bg-[#121212]">
        
        {/* Geri Dön Tuşu */}
        <Link href="/" className="absolute top-8 left-8 text-gray-400 hover:text-white transition-colors flex items-center gap-2 font-medium">
          ← Ana Sayfaya Dön
        </Link>

        <div className="max-w-md w-full mx-auto">
          <h1 className="text-4xl font-black text-white mb-2 tracking-tight">Aramıza Katıl</h1>
          <p className="text-gray-400 mb-8 font-medium">Favori filmlerini kaydetmek ve özel öneriler almak için hemen hesap oluştur.</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* YENİ: Kullanıcı Adı (Nick) Alanı */}
            <div>
              <label className="block text-sm font-bold text-gray-300 mb-2">Kullanıcı Adı (Nick)</label>
              <input 
                type="text" 
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(""); 
                }}
                className="w-full bg-[#1e293b] border border-gray-600 text-white px-4 py-3 rounded-xl focus:outline-none focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316] transition-all"
                placeholder="Örn: SinemaKurdu"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-300 mb-2">E-posta Adresi</label>
              <input 
                type="email" 
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(""); // Yazarken hatayı temizle
                }}
                className="w-full bg-[#1e293b] border border-gray-600 text-white px-4 py-3 rounded-xl focus:outline-none focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316] transition-all"
                placeholder="ornek@eposta.com"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-300 mb-2">Şifre</label>
              <input 
                type="password" 
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(""); 
                }}
                className="w-full bg-[#1e293b] border border-gray-600 text-white px-4 py-3 rounded-xl focus:outline-none focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316] transition-all"
                placeholder="••••••••"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-300 mb-2">Şifre (Tekrar)</label>
              <input 
                type="password" 
                required
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError(""); 
                }}
                className="w-full bg-[#1e293b] border border-gray-600 text-white px-4 py-3 rounded-xl focus:outline-none focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316] transition-all"
                placeholder="••••••••"
              />
              {/* Hata Mesajı Alanı */}
              {error && <p className="text-red-500 text-sm mt-2 font-semibold bg-red-500/10 py-2 px-3 rounded-lg">{error}</p>}
            </div>

            <button 
              type="submit" 
              className="w-full bg-[#f97316] text-white py-4 rounded-xl font-black text-lg hover:bg-orange-600 transition-all shadow-[0_0_20px_rgba(249,115,22,0.3)] hover:shadow-[0_0_30px_rgba(249,115,22,0.5)] mt-4"
            >
              KAYIT OL
            </button>
          </form>

          <p className="mt-8 text-center text-gray-400">
            Zaten hesabın var mı? <Link href="/" className="text-[#f97316] hover:underline font-bold">Giriş Yap</Link>
          </p>
        </div>
      </div>

      {/* Sağ Taraf: Sinematik Görsel */}
      <div className="hidden lg:block lg:w-1/2 relative bg-black border-l border-gray-800">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-40"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#121212] to-transparent"></div>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-12">
           <h2 className="text-5xl font-black text-white mb-4 drop-shadow-2xl">Sana Özel Film Evreni</h2>
           <p className="text-xl text-gray-300 max-w-lg drop-shadow-lg font-medium">Algoritmamız sayesinde zevkine en uygun filmleri keşfet, izlediklerini işaretle ve kendi arşivini oluştur.</p>
        </div>
      </div>

    </main>
  );
}