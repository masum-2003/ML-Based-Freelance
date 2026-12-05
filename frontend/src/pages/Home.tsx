import Banner from "../components/Banner";
import FeaturedFreelancers from "../components/FeaturedFreelancers";
import HowItWorks from "../components/HowItWorks";
import NewsLetter from "../components/NewsLetter";
import SkillsMarquee from "../components/SkillsMarquee";
import CategoryCarousel3D from "../components/CategoryCarousel3D";
import { motion, useScroll, useSpring } from "framer-motion";
import StatsCounter from "../components/StatsCounter";
import Testimonials from "../components/Testimonials";
import WhyChooseUs from "../components/WhyChooseUs";

export default function Home() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });
  return (
    <div>
      {/* Reading progress bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 z-[60] origin-left bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400"
        style={{ scaleX: progress }}
      />
      <Banner />
      <SkillsMarquee />
      <FeaturedFreelancers />
      <CategoryCarousel3D />
      <HowItWorks />
      <WhyChooseUs />
      <Testimonials />
      <StatsCounter />
      <NewsLetter />
    </div>
  );
}
