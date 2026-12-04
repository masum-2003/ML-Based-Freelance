import Banner from "../components/Banner";
import FeaturedFreelancers from "../components/FeaturedFreelancers";
import HowItWorks from "../components/HowItWorks";
import NewsLetter from "../components/NewsLetter";
import SkillsMarquee from "../components/SkillsMarquee";
import StatsCounter from "../components/StatsCounter";
import Testimonials from "../components/Testimonials";
import WhyChooseUs from "../components/WhyChooseUs";

export default function Home() {
  return (
    <div>
      <Banner />
      <SkillsMarquee />
      <FeaturedFreelancers />
      <HowItWorks />
      <WhyChooseUs />
      <Testimonials />
      <StatsCounter />
      <NewsLetter />
    </div>
  );
}
