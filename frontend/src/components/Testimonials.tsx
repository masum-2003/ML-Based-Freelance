import { motion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { Pagination, Autoplay } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import "./Testimonials.css";

interface Testimonial {
  name: string;
  role: string;
  photo: string;
  review: string;
}

const testimonials: Testimonial[] = [
  { name: "Nadia Rahman", role: "Web Developer", photo: "https://i.pravatar.cc/100?img=1", review: "Creative Hut helped me land my first international client. The interface is smooth, and payment is always on time!" },
  { name: "Sajid Hossain", role: "Graphic Designer", photo: "https://i.pravatar.cc/100?img=2", review: "I've worked on multiple gigs here. The lower commission rate is a game changer for freelancers in Bangladesh." },
  { name: "Ayesha Kabir", role: "Digital Marketer", photo: "https://i.pravatar.cc/100?img=3", review: "Being able to withdraw through bKash and Nagad is so convenient. I feel at home while freelancing." },
  { name: "Rafiul Hasan", role: "App Developer", photo: "https://i.pravatar.cc/100?img=4", review: "The support team is super responsive. I always feel heard and respected." },
  { name: "Fatema Jannat", role: "UI/UX Designer", photo: "https://i.pravatar.cc/100?img=5", review: "Finally, a Bangladeshi platform that actually understands freelancers' needs." },
  { name: "Mizanur Rahman", role: "SEO Expert", photo: "https://i.pravatar.cc/100?img=6", review: "The dashboard is clean and intuitive. Finding jobs and getting paid is seamless." },
  { name: "Shanta Akter", role: "Translator", photo: "https://i.pravatar.cc/100?img=7", review: "Thanks to Creative Hut, I've built a consistent income source while staying home." },
  { name: "Tanvir Islam", role: "Content Writer", photo: "https://i.pravatar.cc/100?img=8", review: "I love how I can showcase my portfolio and get discovered without competing globally." },
];

const Testimonials = () => {
  return (
    <section className="bg-white py-24 px-6 md:px-16">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <span className="section-eyebrow">Testimonials</span>
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3">
            What Freelancers Are Saying
          </h2>
          <p className="text-slate-500 max-w-md mx-auto">
            Real reviews from real people building careers through Creative Hut.
          </p>
        </div>

        <Swiper
          modules={[Pagination, Autoplay]}
          spaceBetween={24}
          slidesPerView={1}
          pagination={{ clickable: true }}
          autoplay={{ delay: 4000, disableOnInteraction: false }}
          breakpoints={{
            640: { slidesPerView: 2 },
            1024: { slidesPerView: 3 },
          }}
        >
          {testimonials.map((t, i) => (
            <SwiperSlide key={i}>
              <div className="relative bg-gradient-to-br from-white to-indigo-50/40 border border-slate-200 rounded-2xl p-6 text-left lift-card mb-10 mt-2">
                <span className="absolute top-3 right-5 text-6xl leading-none font-serif text-indigo-100 select-none" aria-hidden="true">"</span>
                <div className="flex items-center gap-3 mb-4">
                  <img src={t.photo} alt={t.name} className="w-11 h-11 rounded-full object-cover ring-2 ring-indigo-100" />
                  <div>
                    <h4 className="font-semibold text-slate-900 text-sm">{t.name}</h4>
                    <p className="text-xs text-slate-400">{t.role}</p>
                  </div>
                </div>
                <div className="flex gap-0.5 mb-2 text-amber-400 text-xs" aria-label="5 stars">★★★★★</div>
                <p className="text-slate-600 text-sm leading-relaxed">"{t.review}"</p>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
};

export default Testimonials;
