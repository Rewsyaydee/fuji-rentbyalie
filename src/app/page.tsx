import SmoothScroll from "@/components/SmoothScroll";
import Grain from "@/components/Grain";
import CustomCursor from "@/components/CustomCursor";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import ManifestoReveal from "@/components/ManifestoReveal";
import FleetSection from "@/components/FleetSection";
import ArchiveCarousel from "@/components/ArchiveCarousel";
import SoocSlider from "@/components/SoocSlider";
import RatesSection from "@/components/RatesSection";
import AvailabilitySection from "@/components/AvailabilitySection";
import BookingSteps from "@/components/BookingSteps";
import TermsSection from "@/components/TermsSection";
import FaqSection from "@/components/FaqSection";
import Footer from "@/components/Footer";
import MobileBookingBar from "@/components/MobileBookingBar";
import BookingBagDrawer from "@/components/booking/BookingBagDrawer";
import { BookingProvider } from "@/components/booking/BookingProvider";

export default function Home() {
  const hasIcs = Boolean(process.env.GCAL_ICS_URL);
  const embedUrl = process.env.NEXT_PUBLIC_GCAL_EMBED_URL || null;

  return (
    <SmoothScroll>
      <BookingProvider>
        <Grain />
        <CustomCursor />
        <Navbar />
        <main>
          <Hero />
          <ManifestoReveal />
          <FleetSection />
          <ArchiveCarousel />
          <SoocSlider />
          <RatesSection />
          <AvailabilitySection hasIcs={hasIcs} embedUrl={embedUrl} />
          <BookingSteps />
          <TermsSection />
          <FaqSection />
        </main>
        <Footer />
        <MobileBookingBar />
        <BookingBagDrawer />
      </BookingProvider>
    </SmoothScroll>
  );
}
