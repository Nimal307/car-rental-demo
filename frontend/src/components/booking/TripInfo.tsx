// Pickup and drop-off place + date + time.

import { formatDate, formatTime } from "../../utils/format";
import "./TripInfo.css";

interface TripInfoProps {
  pickupName: string;
  dropName: string;
  pickupDate: string;
  pickupTime: string;
  dropDate: string;
  dropTime: string;
}

export function TripInfo(props: TripInfoProps) {
  return (
    <div className="trip">
      <div className="trip-leg">
        <span className="trip-dot" />
        <div>
          <span className="trip-kind">Pickup</span>
          <strong>{props.pickupName}</strong>
          <span className="trip-when">
            {formatDate(props.pickupDate)} · {formatTime(props.pickupTime)}
          </span>
        </div>
      </div>
      <div className="trip-leg">
        <span className="trip-dot trip-dot-end" />
        <div>
          <span className="trip-kind">Drop-off</span>
          <strong>{props.dropName}</strong>
          <span className="trip-when">
            {formatDate(props.dropDate)} · {formatTime(props.dropTime)}
          </span>
        </div>
      </div>
    </div>
  );
}
