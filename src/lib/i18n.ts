import type { Language } from './types';

export const copy: Record<Language, {
  nav: { courses: string; batches: string; admissions: string; portals: string; signIn: string; dashboard: string };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    statCourses: string;
    statBatches: string;
    statMode: string;
    statPortals: string;
  };
  courses: {
    heading: string;
    subheading: string;
    all: string;
    details: string;
    apply: string;
    weeks: string;
    empty: string;
  };
  batches: {
    heading: string;
    subheading: string;
    seatsLeft: string;
    nextClass: string;
    instructor: string;
    room: string;
    joinLive: string;
    recordings: string;
  };
  admission: {
    heading: string;
    subheading: string;
    studentName: string;
    guardianName: string;
    phone: string;
    email: string;
    selectCourse: string;
    selectBatch: string;
    mode: string;
    notes: string;
    submit: string;
    whatsapp: string;
    signInPrompt: string;
    success: string;
  };
  notices: { heading: string };
  portal: {
    student: string;
    guardian: string;
    admin: string;
    signOut: string;
    myBatches: string;
    attendance: string;
    applications: string;
    guardianCode: string;
  };
}> = {
  en: {
    nav: {
      courses: 'Courses',
      batches: 'Batches',
      admissions: 'Admissions',
      portals: 'Portals',
      signIn: 'Sign In',
      dashboard: 'Portal',
    },
    hero: {
      eyebrow: 'SkyVon Tech Academy · Hybrid Campus & Live Online',
      title: 'Practical IT education built for students and families',
      subtitle: 'Learn coding, web engineering, and robotics in our hybrid batches—with dedicated Student and Guardian portals for classes, attendance, and fee tracking.',
      primaryCta: 'Apply for Admission',
      secondaryCta: 'Explore Courses',
      statCourses: 'Active Courses',
      statBatches: 'Open & Running Batches',
      statMode: 'Hybrid Delivery',
      statPortals: 'Student & Guardian Access',
    },
    courses: {
      heading: 'Academy Courses',
      subheading: 'Structured programs with transparent duration, fees, and hybrid delivery options.',
      all: 'All Courses',
      details: 'View Syllabus',
      apply: 'Apply Now',
      weeks: 'weeks',
      empty: 'No courses published yet. Sign in as Admin to initialize academy data.',
    },
    batches: {
      heading: 'Active Hybrid Batches',
      subheading: 'Attend in person at our labs or join live online with recorded session access.',
      seatsLeft: 'seats left',
      nextClass: 'Next class',
      instructor: 'Instructor',
      room: 'Room',
      joinLive: 'Live Class',
      recordings: 'Recordings',
    },
    admission: {
      heading: 'Online Admission',
      subheading: 'Submit an application directly to SkyVon Tech Academy and track review status from your Student Portal.',
      studentName: 'Student Full Name',
      guardianName: 'Guardian Name (optional)',
      phone: 'Contact Phone',
      email: 'Email Address',
      selectCourse: 'Course',
      selectBatch: 'Preferred Batch',
      mode: 'Class Mode',
      notes: 'Questions or Learning Goals',
      submit: 'Submit Application',
      whatsapp: 'Send via WhatsApp',
      signInPrompt: 'Sign in with Google to save your application and track status online.',
      success: 'Application submitted. You can track its status inside the Student Portal.',
    },
    notices: { heading: 'Academy Notices' },
    portal: {
      student: 'Student Portal',
      guardian: 'Guardian Portal',
      admin: 'Admin Workspace',
      signOut: 'Sign Out',
      myBatches: 'Enrolled Hybrid Batches',
      attendance: 'Attendance Log',
      applications: 'My Applications',
      guardianCode: 'Guardian Link Code',
    },
  },
  bn: {
    nav: {
      courses: 'কোর্সসমূহ',
      batches: 'ব্যাচ',
      admissions: 'ভর্তি',
      portals: 'পোর্টাল',
      signIn: 'সাইন ইন',
      dashboard: 'পোর্টাল',
    },
    hero: {
      eyebrow: 'SkyVon Tech Academy · হাইব্রিড ক্যাম্পাস ও লাইভ অনলাইন',
      title: 'শিক্ষার্থী ও অভিভাবকদের জন্য আধুনিক হাইব্রিড আইটি শিক্ষা',
      subtitle: 'কোডিং, ওয়েব ডেভেলপমেন্ট ও রোবোটিক্স শিখুন আমাদের হাইব্রিড ব্যাচে—ক্লাস রুটিন, উপস্থিতি ও ফি ট্র্যাকিংয়ের জন্য রয়েছে আলাদা স্টুডেন্ট ও গার্ডিয়ান পোর্টাল।',
      primaryCta: 'ভর্তির আবেদন করুন',
      secondaryCta: 'কোর্স দেখুন',
      statCourses: 'চলমান কোর্স',
      statBatches: 'খোলা ও চলমান ব্যাচ',
      statMode: 'হাইব্রিড ক্লাস',
      statPortals: 'স্টুডেন্ট ও অভিভাবক পোর্টাল',
    },
    courses: {
      heading: 'একাডেমি কোর্সসমূহ',
      subheading: 'সময়কাল, ফি এবং হাইব্রিড ক্লাসের বিস্তারিতসহ প্রতিটি কোর্সের সিলেবাস।',
      all: 'সব কোর্স',
      details: 'সিলেবাস দেখুন',
      apply: 'আবেদন করুন',
      weeks: 'সপ্তাহ',
      empty: 'এখনো কোনো কোর্স প্রকাশিত হয়নি। অ্যাডমিন হিসেবে সাইন ইন করে ডেটা সেটআপ করুন।',
    },
    batches: {
      heading: 'চলমান হাইব্রিড ব্যাচ',
      subheading: 'ল্যাবে সরাসরি অথবা লাইভ অনলাইন ক্লাসে অংশ নিন—সাথে থাকছে রেকর্ডেড ভিডিও অ্যাক্সেস।',
      seatsLeft: 'টি আসন বাকি',
      nextClass: 'পরবর্তী ক্লাস',
      instructor: 'ইন্সট্রাক্টর',
      room: 'রুম',
      joinLive: 'লাইভ ক্লাস',
      recordings: 'রেকর্ডিং',
    },
    admission: {
      heading: 'অনলাইন ভর্তি আবেদন',
      subheading: 'সরাসরি আবেদন জমা দিন এবং স্টুডেন্ট পোর্টাল থেকে আপনার ভর্তির অবস্থা ট্র্যাক করুন।',
      studentName: 'শিক্ষার্থীর পূর্ণ নাম',
      guardianName: 'অভিভাবকের নাম (ঐচ্ছিক)',
      phone: 'যোগাযোগের ফোন নম্বর',
      email: 'ইমেইল ঠিকানা',
      selectCourse: 'কোর্স নির্বাচন করুন',
      selectBatch: 'পছন্দের ব্যাচ',
      mode: 'ক্লাসের মাধ্যম',
      notes: 'প্রশ্ন বা লক্ষ্য',
      submit: 'আবেদন জমা দিন',
      whatsapp: 'WhatsApp-এ পাঠান',
      signInPrompt: 'আবেদন সেভ করতে ও স্ট্যাটাস ট্র্যাক করতে Google দিয়ে সাইন ইন করুন।',
      success: 'আবেদন জমা হয়েছে। স্টুডেন্ট পোর্টাল থেকে এর আপডেট দেখতে পারবেন।',
    },
    notices: { heading: 'একাডেমি নোটিশ' },
    portal: {
      student: 'স্টুডেন্ট পোর্টাল',
      guardian: 'গার্ডিয়ান পোর্টাল',
      admin: 'অ্যাডমিন ওয়ার্কস্পেস',
      signOut: 'সাইন আউট',
      myBatches: 'ভর্তি হওয়া হাইব্রিড ব্যাচ',
      attendance: 'উপস্থিতির তালিকা',
      applications: 'আমার আবেদনসমূহ',
      guardianCode: 'অভিভাবক লিংক কোড',
    },
  },
};

export function formatBdt(amount: number): string {
  return `৳${amount.toLocaleString('en-US')}`;
}
