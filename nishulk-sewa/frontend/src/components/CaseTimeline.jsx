const CaseTimeline = ({ caseData }) => {

  const timeline = [

    {
      label: "Case Reported",
      icon: "📢",
      time: caseData.createdAt,
    },

    {
      label: "Volunteer Assigned",
      icon: "👨‍🚒",
      time: caseData.acceptedAt,
    },

    {
      label: "Reached Destination",
      icon: "📍",
      time: caseData.reachedAt,
    },

    {
      label: "Moved To Shelter",
      icon: "🏠",
      time: caseData.shelteredAt,
    },

    {
      label: "Family Verified",
      icon: "👨‍👩‍👧",
      time: caseData.familyVerifiedAt,
    },

    {
      label: "Reunited",
      icon: "❤️",
      time: caseData.reunitedAt,
    },

  ];

  return (

    <div className="mt-6">

      <h3
        className="
        text-lg
        font-bold
        mb-4
        "
      >

        Rescue Timeline

      </h3>

      <div className="space-y-5">

        {

          timeline.map(

            (step, index) => (

              <div
                key={index}
                className="
                flex
                items-start
                gap-4
                "
              >

                {/* LINE + DOT */}

                <div
                  className="
                  flex
                  flex-col
                  items-center
                  "
                >

                  <div

                    className={`
                    w-5
                    h-5
                    rounded-full
                    flex
                    items-center
                    justify-center
                    text-xs

                    ${
                      step.time

                        ? "bg-green-500 text-white"

                        : "bg-gray-300"
                    }

                    `}
                  >

                    {
                      step.time

                        ? "✓"

                        : ""
                    }

                  </div>

                  {

                    index !== timeline.length - 1 && (

                      <div
                        className={`
                        w-1
                        h-12

                        ${
                          step.time

                            ? "bg-green-500"

                            : "bg-gray-300"
                        }
                        `}
                      />

                    )

                  }

                </div>

                {/* TEXT */}

                <div>

                  <h4
                    className="
                    font-semibold
                    "
                  >

                    {step.icon}

                    {" "}

                    {step.label}

                  </h4>

                  {

                    step.time ? (

                      <p
                        className="
                        text-sm
                        text-gray-500
                        "
                      >

                        {

                          new Date(
                            step.time
                          ).toLocaleString()

                        }

                      </p>

                    ) : (

                      <p
                        className="
                        text-sm
                        text-gray-400
                        "
                      >

                        Pending

                      </p>

                    )

                  }

                </div>

              </div>

            )

          )

        }

      </div>

    </div>

  );

};

export default CaseTimeline;