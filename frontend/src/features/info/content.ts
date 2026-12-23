// Text content for the info pages. Edit wording here without touching the page code.

export const SERVICES = [
  {
    price: "FROM ONLY €6 / DAY",
    title: "Child amenities",
    text: "Add baby car seats and booster seats for your little ones when you book.",
    image: "/img/baby_car_seat.jpg",
  },
  {
    price: "FREE",
    title: "Car delivery",
    text: "Free delivery and collection at selected locations, or anywhere on Mahé for rentals above 3 days.",
    image: "/img/car-delivery.jpeg",
  },
  {
    price: "FROM €10 / DAY",
    title: "Insurance packages",
    text: "Choose a Collision Damage Waiver that suits you, from a €1,500 excess down to full cover.",
    image: "/img/booster_seat.jpg",
  },
];

export const ABOUT = {
  title: "10+ years of passion and service excellence",
  story:
    "Founded in 2014, Spring Car Hire has established itself in the car rental industry of the Seychelles. " +
    "For over a decade we have served our customers with the highest standards in vehicle quality, rental " +
    "support and peace-of-mind service, always with the customer experience in mind.",
  values: [
    { title: "Forefront of innovation", text: "Book online in minutes and manage your booking any time with your reference." },
    { title: "We cater to your comfort", text: "Well-maintained, air-conditioned cars, child seats and free delivery options." },
    { title: "Competitive prices", text: "Clear daily rates with no hidden fees. Only 50% is paid upfront." },
  ],
};

export interface TermsSection {
  heading: string;
  paragraphs?: string[];
  list?: string[];
}

export const TERMS: { title: string; sections: TermsSection[] }[] = [
  {
    title: "Terms & Conditions of Hire",
    sections: [
      {
        heading: "Introduction",
        paragraphs: [
          "The person hiring the car (the Hirer) agrees with Spring Car Hire (the Owners) that any motor vehicle (the Vehicle) hired to them shall be hired subject to the following terms and conditions.",
        ],
      },
      {
        heading: "Hire term",
        paragraphs: [
          "The hire is for the period agreed between the Hirer and the Owners at the start of the hire, as shown in the Owners' records. To extend the hire, the Hirer must obtain the Owners' consent at least 24 hours before the extension starts and pay the additional charges.",
        ],
      },
      {
        heading: "Use of the car",
        paragraphs: ["The Vehicle shall not be used:"],
        list: [
          "By anyone other than the Hirer, or a driver authorised by the Hirer and accepted by the Owners after showing their driving licence in person;",
          "To carry more passengers than the Vehicle is built to accommodate;",
          "Against any law, or in a way that causes damage or risk to the public, the Vehicle or its occupants;",
          "For racing, pacing or speed testing;",
          "To transport goods in violation of Customs regulations or in any other illegal manner;",
          "Under the influence of alcohol, drugs or any substance that impairs the ability to drive;",
          "By anyone who has given a false name, age, address or driving licence.",
        ],
      },
      {
        heading: "Condition of vehicle & upkeep",
        paragraphs: [
          "The Hirer shall return the Vehicle in the same condition as delivered, fair wear and tear excepted. Ordinary roadside repairs and routine maintenance are the Hirer's responsibility. For a serious mechanical breakdown caused by an inherent defect, the Hirer must stop using the Vehicle and inform the Owners immediately; the Owners will then bear the cost of repairs. The Hirer shall keep oil and water at the correct level and maintain the correct tyre pressure.",
        ],
      },
      {
        heading: "Theft and injury",
        paragraphs: [
          "While the Vehicle is in their care, the Hirer accepts full liability if it is stolen or damaged through the wilful act, neglect or default of themselves or any third party, until the Vehicle is returned to the Owners.",
        ],
      },
      {
        heading: "Loss or damage to vehicle",
        list: [
          "The Hirer is liable for loss of or damage to the Vehicle up to its full amount, however caused.",
          "The Owners decide whether to provide a replacement vehicle after an accident. The Hirer is responsible for loss of hire revenue while the Vehicle is under repair.",
          "Damage caused by driving in unsuitable areas, or where no other vehicle is involved, may be charged to the Hirer.",
        ],
      },
      {
        heading: "Insurance & third party risks",
        paragraphs: [
          "The Hirer is insured under the Owners' standard motor vehicle policy, in accordance with the laws of Seychelles, with limited third-party cover. The Hirer bears the first €2,000 of any accident involving another vehicle. Third-party insurance covers passengers but not the driver. Damage caused under the influence of alcohol or drugs is not covered.",
        ],
      },
      {
        heading: "Return of vehicle",
        paragraphs: [
          "The Hirer shall return the Vehicle on or before the end of the hire term, or on the Owners' demand. Returning the Vehicle early does not automatically entitle the Hirer to a pro rata refund.",
        ],
      },
      {
        heading: "Accident",
        paragraphs: [
          "In an accident, the Hirer must inform the Owners immediately and have the case investigated on the spot by the Police. The Vehicle must not be moved. The Hirer should note witnesses' and other parties' details and hand all documents to the Owners. The Vehicle must never be driven on a flat tyre.",
        ],
      },
      {
        heading: "Traffic offences & indemnity",
        paragraphs: [
          "The Hirer is liable for all fines and court costs for parking, traffic or other violations during the hire, and indemnifies the Owners against third-party claims not covered by the insurance policy.",
        ],
      },
    ],
  },
  {
    title: "Online Booking",
    sections: [
      {
        heading: "Booking confirmation",
        paragraphs: [
          "When your booking is complete, your booking reference is shown on screen. Keep it safe: with your reference and email address you can view or cancel your booking at any time on the My Booking page.",
        ],
      },
      {
        heading: "Fares",
        list: [
          "Full CDW: €40 per day, no excess for damage to the vehicle.",
          "CDW €1,000 excess: €20 per day, refundable €1,000 deposit taken at delivery.",
          "CDW €1,500 excess: €10 per day, refundable €1,500 deposit taken at delivery.",
        ],
      },
      {
        heading: "Payment",
        paragraphs: ["50% of the total is paid online when booking. The remaining balance is paid at pickup."],
      },
      {
        heading: "Cancellations & refunds",
        paragraphs: [
          "Cancellations made more than 24 hours before pickup receive a full refund of the amount paid. Later cancellations receive a 50% refund. Refunds reach your card within 2 business days.",
        ],
      },
    ],
  },
  {
    title: "Privacy Policy",
    sections: [
      {
        heading: "Your data",
        paragraphs: [
          "We only use your personal details to provide the services you booked. They are never shared with third parties unless required by law or with your consent. Full card numbers are never stored: only the last four digits are kept for your reference.",
          "You can ask for a copy of the personal data we hold about you, or ask us to delete it, except for data we must keep for legal or administrative reasons.",
        ],
      },
    ],
  },
];
