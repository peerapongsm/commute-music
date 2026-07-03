import Link from "next/link";
import CommuteMusicApp from "@/components/CommuteMusicApp";

export default function HomePage() {
  return (
    <>
      <header className="app-header">
        <h1>เพลงจากเส้นทางของคุณ</h1>
        <p>เลือกสาย เลือกสถานีต้น-ปลาย แล้วฟังเส้นทางเดินทางของคุณเป็นเพลง</p>
        <div className="nav-buttons">
          <Link href="/method/" className="btn btn-outline">
            เพลงนี้มายังไง?
          </Link>
        </div>
      </header>
      <main>
        <CommuteMusicApp />
      </main>
      <footer className="app-footer">
        <p>เพลงจากเส้นทางของคุณ · ไร้ประโยชน์โดยตั้งใจ · สังเคราะห์สดด้วย Web Audio API</p>
      </footer>
    </>
  );
}
